import React,{useId,useState} from 'react';
export default function ReferenceObjectCount({total,editor}:{total:number;editor:React.ReactNode}){
 const [open,setOpen]=useState(false),id=useId();
 return <div className="reference-object-count"><button type="button" aria-label={`Edit ${total} selected objects`} aria-expanded={open} aria-controls={id} onClick={()=>setOpen(value=>!value)}>{total} {total===1?'object':'objects'}</button>{open&&<div id={id} className="reference-object-editor">{editor}</div>}</div>;
}
