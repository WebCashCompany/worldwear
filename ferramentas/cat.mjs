import fs from 'fs';
const V={ 'vestido':{vermelho:'#c4122f',preto:'#26222a',oliva:'#6d6f45'},'camiseta':{branco:'#f3f0ec',preto:'#26222a',rosa:'#f0a3bf'},'moletom':{cinza:'#a9a8ad',preto:'#26222a',vinho:'#6b1730'},'saia':{rosa:'#ef9fbb',caramelo:'#b47c48',preto:'#26222a'},'calca':{jeans:'#5f7a9f',preto:'#26222a',areia:'#d8c7ac'},'jaqueta':{verde:'#5e6448',preto:'#26222a',vinho:'#6b1730'},'regata':{branco:'#f3f0ec',lilas:'#b7a3d6',vermelho:'#c4122f'},'bermuda':{areia:'#d8c7ac',marrom:'#6a4632'},'bolsa':{cru:'#e8dcc4',vermelho:'#c4122f'}};
const o=[];for(const [p,cs] of Object.entries(V)){let k=0;for(const [c,h] of Object.entries(cs)){o.push({nome:`${p}-${c}`,w:560,h:700,itens:[{p,cor:h,ry:-.3}]});if(!k++)o.push({nome:`${p}-${c}-2`,w:560,h:700,itens:[{p,cor:h,ry:2.75}]})}}
o.push({nome:'camiseta-estampada',w:560,h:700,itens:[{p:'camiseta',cor:'#f3f0ec',ry:-.3,e:1}]},{nome:'camiseta-estampada-2',w:560,h:700,itens:[{p:'camiseta',cor:'#f3f0ec',ry:2.75}]});
const look=(nome,itens)=>o.push({nome,w:720,h:1080,alt:1.06,itens});
look('look-1',[{p:'calca',cor:'#5f7a9f',y:-1.0,ry:-.35,s:.95},{p:'regata',cor:'#f3f0ec',y:0,ry:-.35,s:1.0},{p:'bolsa',cor:'#c4122f',x:.85,y:-1.15,z:.2,ry:-.7,s:.62}]);
look('look-2',[{p:'bermuda',cor:'#d8c7ac',y:-1.2,ry:.3,s:1},{p:'moletom',cor:'#6b1730',y:0,ry:.3,s:1}]);
look('look-3',[{p:'saia',cor:'#26222a',y:-.85,ry:-.2,s:1.05},{p:'regata',cor:'#b7a3d6',y:-.02,ry:-.2,s:1}]);
o.push({nome:'grupo-1',w:1400,h:900,alt:1.02,itens:[{p:'jaqueta',cor:'#5e6448',x:-1.75,y:.1,ry:.35,z:-.5},{p:'vestido',cor:'#c4122f',x:-.55,y:.05,ry:-.35},{p:'camiseta',cor:'#f3f0ec',x:.75,y:.1,ry:.25,z:-.3},{p:'calca',cor:'#5f7a9f',x:1.95,y:.1,ry:-.3,z:-.4}]});
fs.writeFileSync('fotos.json',JSON.stringify(o));console.log(o.length)
