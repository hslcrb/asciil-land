import {readFileSync} from 'node:fs'
// Reuse the published illustration for the live canvas and both film passes.
export function input(path){
 if(path.endsWith('.png'))return 'const source="data:image/png;base64,'+readFileSync(path).toString('base64')+'";'
 return readFileSync(path,'utf8')
}
