const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
function harness({throws=false,unsupported=false}={}){
 const events={}, field={disabled:true}, notice={textContent:'example'}, contact={type:'tel'}, kind={value:''}, title={textContent:''}, close={focus(){},addEventListener(){}};
 const form={querySelector:()=>field,reset(){},dataset:{consentVersion:''},elements:{namedItem:n=>n==='contact'?contact:{value:'phone',addEventListener(){}}},addEventListener(){}};
 const d={open:false,querySelector:q=>q==='#request-kind'?kind:q==='#request-title'?title:close,addEventListener(){},showModal:unsupported?undefined:function(){if(throws)throw Error('unavailable');this.open=true;}};
 const context={document:{getElementById:n=>n==='request-dialog'?d:n==='request-preview'?form:notice,addEventListener:(k,f)=>events[k]=f},location:{protocol:'https:',hostname:'example'},setTimeout,clearTimeout,console};
 vm.createContext(context);vm.runInContext('Object.hasOwn=undefined',context);vm.runInContext(fs.readFileSync('preview-public/request.js','utf8'),context);
 let prevented=0,stopped=0;const link={dataset:{request:'performance'}};const ev={target:{closest:()=>link},button:0,preventDefault(){prevented++},stopPropagation(){stopped++}};if(events.click)events.click(ev);
 return {prevented,stopped,open:d.open,kind:kind.value,fieldDisabled:field.disabled};
}
assert.deepEqual(harness(),{prevented:1,stopped:1,open:true,kind:'performance',fieldDisabled:true});
assert.equal(harness({throws:true}).prevented,0,'failed showModal must not cancel native contact link');
assert.equal(harness({unsupported:true}).prevented,0,'unsupported dialog must preserve native contact link');
console.log('PASS: booking remains disabled; native contact fallback works without showModal/Object.hasOwn');
