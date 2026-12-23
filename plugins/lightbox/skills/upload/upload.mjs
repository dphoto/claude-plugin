#!/usr/bin/env node
// Upload the photos and videos in a folder to one Lightbox album.
//
//   LIGHTBOX_TOKEN=pat_… node upload.mjs <folder> --title "Album title"
//   LIGHTBOX_TOKEN=pat_… node upload.mjs <folder> --album <album_id>
//
// Add --dry-run to list what would be uploaded without sending anything.
// A file whose name is already in the album is skipped, so the same command
// can be run again after a failure. Needs Node 20+ and `npm install @lightboxco/sdk`.

import { openAsBlob } from 'node:fs'
import { readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import Lightbox from '@lightboxco/sdk'

// Errors that every later file would hit too
const fatal = [ 'invalid_token', 'token_scope', 'account_full', 'account_expired' ]

const { values, positionals } = parseArgs( {
	allowPositionals: true,
	options: {
		album: { type: 'string' },
		title: { type: 'string' },
		'dry-run': { type: 'boolean' }
	}
} )

const folder = positionals[ 0 ]
const token = process.env.LIGHTBOX_TOKEN

// A failure outside the upload loop ends the run with its reason, not a stack trace
process.on( 'uncaughtException', e => {

	console.error( 'Failed: ' + ( e.message || e ) )
	process.exit( 1 )

} )

if( !folder || ( !values.album && !values.title ) ){

	console.error( 'Usage: node upload.mjs <folder> ( --album <album_id> | --title "Album title" ) [--dry-run]' )
	process.exit( 1 )

}

if( !token ){

	console.error( 'Set LIGHTBOX_TOKEN to the token of an app with edit access (Lightbox, Settings → Apps).' )
	process.exit( 1 )

}

const client = new Lightbox( { auth_token: token, app_name: 'FolderUpload' } )

// The folder's own files, leaving out hidden ones and the ._ files macOS adds
const entries = await readdir( folder, { withFileTypes: true } )
const names = entries
	.filter( entry => entry.isFile() && !entry.name.startsWith( '.' ) && entry.name.includes( '.' ) )
	.map( entry => entry.name )
	.sort()

// Find the album, or say which one would be created
const album = values.album
	? await client.albums.get( values.album )
	: values[ 'dry-run' ] ? { album_title: values.title } : await client.albums.create( { album_title: values.title, album_folder: false } )

if( album.album_folder ){

	console.error( `"${ album.album_title }" is a folder, which holds albums and no photos. Name an album.` )
	process.exit( 1 )

}

// The names the album already holds
const existing = new Set()

if( album.album_id ){

	for await( const file of client.files.iterate( { album_id: album.album_id } ) ) existing.add( file.file_filename )

}

const pending = names.filter( name => !existing.has( name ) )

console.log( `${ pending.length } to upload to "${ album.album_title }", ${ names.length - pending.length } already there` )

if( values[ 'dry-run' ] ){

	for( const name of pending ) console.log( '  ' + name )

	process.exit( 0 )

}

const failed = []

// One at a time: the SDK already sends a large file in parallel parts
for( const [ index, name ] of pending.entries() ){

	try{

		await send( name ).catch( async( e ) => {

			// An app's token can make 120 changes a minute: wait out the minute, then once more
			if( e.status !== 429 ) throw e

			console.log( 'Slowing down for a minute...' )
			await new Promise( resolve => setTimeout( resolve, 60000 ) )

			return send( name )

		} )

		console.log( `${ index + 1 }/${ pending.length }  ${ name }` )

	} catch( e ){

		console.error( `${ index + 1 }/${ pending.length }  ${ name }  failed: ${ e.code || e.message }` )

		failed.push( name )

		if( fatal.includes( e.code ) ){

			console.error( 'Stopping: ' + e.message )

			break

		}

	}

}

console.log( `Uploaded ${ pending.length - failed.length }, failed ${ failed.length }. Album id: ${ album.album_id }` )

process.exit( failed.length ? 1 : 0 )


// Send one file to the album
async function send( name ){

	// A blob over the file on disk, so a large video is never read into memory whole
	const blob = await openAsBlob( join( folder, name ) )

	return client.files.upload( blob, { album_id: album.album_id, file_filename: name } )

}
