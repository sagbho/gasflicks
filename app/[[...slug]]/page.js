import {readAlbums,seed} from '../../lib/shared.js';
import Site from '../site';
export const dynamic='force-dynamic';
export default async function Page(){let albums=seed;try{albums=await readAlbums()}catch{}return <Site albums={albums}/> }
