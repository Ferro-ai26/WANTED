const fs=require('node:fs'),vm=require('node:vm');
process.chdir(__dirname);
const testBuild=process.argv.includes('--test');
const output=testBuild?'../WANTED-v3.3-Test.html':'../index.html';
const load=f=>fs.readFileSync(f,'utf8');
let html=load('index.html');
for(const name of ['engine','render','audio','taxi','garage','practice','cinema','ui','style']){
  let data=load(name+(name==='style'?'.css':'.js'));
  if(name==='practice'&&!testBuild){
    data="const Practice=Object.freeze({available:false,on:false,menu(){},toggle(){},show(){},handle(){}});";
  }
  if(name!=='style')new vm.Script(data,{filename:name+'.js'});
  else for(const [key,art] of Object.entries({ART:'title',BAYART:'garage',INFERNO:'inferno',ARREST:'arrest'})){
    const bytes=fs.readFileSync(art+'.webp');
    if(!bytes.length||!data.includes('base64,'+key))throw Error('Missing artwork: '+art);
    data=data.replace('base64,'+key,'base64,'+bytes.toString('base64'));
  }
  html=html.replace('/*'+(name==='audio'?'MUSIC':name.toUpperCase())+'*/',()=>data);
}
new vm.Script(html.split('<script>')[1].split('</script>')[0]);
fs.writeFileSync(output,html);
console.log('Game bytes:',Buffer.byteLength(html));
