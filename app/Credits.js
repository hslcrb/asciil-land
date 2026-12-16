export default function Credits({work,compact=false}){
 const roles=work.authorship
 if(!roles)return null
 return <dl className={'roles'+(compact?' brief':'')} aria-label="제작 구분">
 <div><dt>휴먼 프리미엄</dt><dd>{roles.human}</dd></div>
 <div><dt>제네레이티브</dt><dd>{roles.generative}</dd></div>
 </dl>
}
