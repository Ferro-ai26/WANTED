const fs=require('node:fs'),vm=require('node:vm');
const path=require('node:path');
const load=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
function build(testBuild=false,config=JSON.parse(load('leaderboard.json'))){
  let html=load('index.html');
  const {project,publishableKey}=config;
  if((project||publishableKey)&&(!/^[a-z0-9]{20}$/.test(project)||!/^sb_publishable_[A-Za-z0-9_-]{20,}$/.test(publishableKey))){
    throw Error('Provide a Supabase project ref and publishable key only.');
  }
  const online=!testBuild&&project?{project,publishableKey}:null;
  for(const name of ['engine','render','audio','taxi','garage','practice','cinema','rankings','ui','style']){
    let data=load(name+(name==='style'?'.css':'.js'));
    if(name==='rankings')data=data.replace('/*CONFIG*/null',JSON.stringify(online));
    if(name==='practice'&&!testBuild){
      data="const Practice=Object.freeze({available:false,on:false,menu(){},toggle(){},show(){},handle(){}});";
    }
    if(name!=='style')new vm.Script(data,{filename:name+'.js'});
    else for(const [key,art] of Object.entries({ART:'title',BAYART:'garage',INFERNO:'inferno',ARREST:'arrest'})){
      const bytes=fs.readFileSync(path.join(__dirname,art+'.webp'));
      if(!bytes.length||!data.includes('base64,'+key))throw Error('Missing artwork: '+art);
      data=data.replace('base64,'+key,'base64,'+bytes.toString('base64'));
    }
    html=html.replace('/*'+(name==='audio'?'MUSIC':name.toUpperCase())+'*/',()=>data);
  }
  new vm.Script(html.split('<script>')[1].split('</script>')[0]);
  return html;
}
if(require.main===module){
  const testBuild=process.argv.includes('--test');
  const html=build(testBuild);
  const output=testBuild?'../WANTED-v3.4-Test.html':'../index.html';
  fs.writeFileSync(path.join(__dirname,output),html);
  console.log('Game bytes:',Buffer.byteLength(html));
}
module.exports=build;
