import React from 'react';
/** Local photography is shared by the canvas and SVG reference previews. */
export default function ProductIllustration({label}:{label:string}){
 const file=/lamp/i.test(label)?'table-lamp':/vase|bowl|ceramic/i.test(label)?'ceramic-vase':/stool|dining|birch|walnut|upholstered/i.test(label)?'dining-chair':'lounge-chair';
 return <svg className="product-illustration" width="100%" height="100%" viewBox="0 0 160 120" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><image href={`/products/${file}.jpg`} width="160" height="120" preserveAspectRatio="xMidYMid slice"/></svg>;
}
