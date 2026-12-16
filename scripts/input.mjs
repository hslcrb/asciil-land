import {readFileSync} from 'node:fs'
// Reuse the published illustration for the live canvas and both film passes.
export function input(path){
 if(Array.isArray(path))return 'const source='+JSON.stringify(path.map(file=>'data:image/png;base64,'+readFileSync(file).toString('base64')))+';'
 if(path.endsWith('.png'))return 'const source="data:image/png;base64,'+readFileSync(path).toString('base64')+'";'
 return readFileSync(path,'utf8')
}
