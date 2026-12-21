/* Read-only toolbar presentation. It neither grants nor consumes inventory.
   Only the existing restart action is enabled at this checkpoint. */
const workshopToolbar=(()=>{
  const order=Object.freeze(['freeze','hammer','sand','restart']);
  const validCount=n=>Number.isSafeInteger(n)&&n>=0;
  function badgeValue(n){
    if(!validCount(n))return {text:'—',description:'Inventory unavailable',compact:false};
    return {text:n>99?'99+':String(n),description:n+' available',compact:n>99};
  }
  function mount({root,tools,artwork,create}){
    const buttons=new Map(),badges=new Map();
    for(const id of order){
      const tool=tools[id],button=create('button');
      button.id=id;
      button.type='button';
      button.setAttribute('class','tool-button');
      button.setAttribute('aria-label',tool.label);
      const image=create('img');image.src=artwork(tool.art);image.alt='';
      image.setAttribute('class','tool-icon');image.setAttribute('draggable','false');
      button.append(image);
      if(id!=='restart'){
        button.disabled=true;
        button.setAttribute('data-preview','true');
        const badge=create('span');badge.setAttribute('class','tool-badge');badge.setAttribute('aria-hidden','true');
        const description=create('span');description.id='tool-description-'+id;description.setAttribute('class','visually-hidden');
        button.setAttribute('aria-describedby',description.id);
        button.append(badge);button.append(description);badges.set(id,{badge,description});
      }
      root.append(button);buttons.set(id,button);
    }
    function setInventory(inventory){
      for(const [id,{badge,description}] of badges){
        const value=badgeValue(inventory?.[id]);
        if(badge.textContent!==value.text)badge.textContent=value.text;
        badge.setAttribute('data-compact',String(value.compact));
        const text=value.description+'. Power-up not yet available in this preview.';
        if(description.textContent!==text)description.textContent=text;
      }
    }
    setInventory(null);
    return Object.freeze({setInventory});
  }
  return Object.freeze({order,badgeValue,mount});
})();
if(typeof module!=='undefined'&&module.exports)module.exports=workshopToolbar;
