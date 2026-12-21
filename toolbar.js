/* Read-only toolbar presentation. It neither grants nor consumes inventory.
   The controller supplies round availability for Freeze, Hammer and Sand. */
const workshopToolbar=(()=>{
  const order=Object.freeze(['freeze','hammer','sand','restart']);
  const validCount=n=>Number.isSafeInteger(n)&&n>=0;
  function badgeValue(n){
    if(!validCount(n))return {text:'—',description:'Inventory unavailable',compact:false};
    return {text:n>99?'99+':String(n),description:n+' available',compact:n>99};
  }
  function mount({root,tools,artwork,create}){
    const buttons=new Map(),badges=new Map();
    let inventory=null,freezeState={state:'ready',suspended:false,frozen:false},hammerState={armed:false,busy:false},sandState={busy:false,bonusSeconds:10};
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
        const badge=create('span');badge.setAttribute('class','tool-badge');badge.setAttribute('aria-hidden','true');
        const description=create('span');description.id='tool-description-'+id;description.setAttribute('class','visually-hidden');
        button.setAttribute('aria-describedby',description.id);
        button.append(badge);button.append(description);badges.set(id,{badge,description});
      }
      root.append(button);buttons.set(id,button);
    }
    function update(){
      for(const [id,{badge,description}] of badges){
        const value=badgeValue(inventory?.[id]);
        if(badge.textContent!==value.text)badge.textContent=value.text;
        const compact=String(value.compact);
        if(badge.lastCompact!==compact){badge.setAttribute('data-compact',compact);badge.lastCompact=compact;}
        let hint='Power-up not yet available in this preview.';
        if(id==='freeze'){
          const available=validCount(inventory?.freeze)&&inventory.freeze>0;
          const enabled=available&&freezeState.state==='playing'&&!freezeState.suspended&&!freezeState.frozen;
          const button=buttons.get(id);
          if(button.disabled!==!enabled)button.disabled=!enabled;
          hint=freezeState.frozen?'Timer frozen. Wait until freeze ends.':
            !validCount(inventory?.freeze)?'Cannot verify freeze stock.':
            !available?'No freeze available.':
            freezeState.suspended?'Game paused.':
            freezeState.state==='ready'?'Start the puzzle first.':
            freezeState.state!=='playing'?'Round ended.':'Pause the countdown temporarily.';
        }
        if(id==='hammer'){
          const button=buttons.get(id),available=validCount(inventory?.hammer)&&inventory.hammer>0;
          const enabled=freezeState.state==='playing'&&!freezeState.suspended&&!hammerState.busy&&(available||hammerState.armed);
          if(button.disabled!==!enabled)button.disabled=!enabled;
          const pressed=String(hammerState.armed);
          if(button.lastPressed!==pressed){button.setAttribute('aria-pressed',pressed);button.lastPressed=pressed;}
          hint=hammerState.busy?'Hammer striking.':hammerState.armed?'Select a block, or tap Hammer again to cancel.':
            !validCount(inventory?.hammer)?'Cannot verify hammer stock.':!available?'No hammer available.':
            freezeState.suspended?'Game paused.':freezeState.state==='ready'?'Start the puzzle first.':
            freezeState.state!=='playing'?'Round ended.':'Select a block to destroy.';
        }
        if(id==='sand'){
          const button=buttons.get(id),available=validCount(inventory?.sand)&&inventory.sand>0;
          const enabled=freezeState.state==='playing'&&!freezeState.suspended&&!sandState.busy&&available;
          if(button.disabled!==!enabled)button.disabled=!enabled;
          hint=sandState.busy?'Time added. Please wait.':!validCount(inventory?.sand)?'Cannot verify hourglass stock.':
            !available?'No hourglass available.':freezeState.suspended?'Game paused.':
            freezeState.state==='ready'?'Start the puzzle first.':freezeState.state!=='playing'?'Round ended.':
            'Add '+sandState.bonusSeconds+' seconds to the countdown.';
        }
        const text=value.description+'. '+hint;
        if(description.textContent!==text)description.textContent=text;
      }
    }
    function setInventory(next){inventory=next;update();}
    function setFreezeState(next){freezeState=next;update();}
    function setHammerState(next){hammerState=next;update();}
    function setSandState(next){sandState=next;update();}
    setInventory(null);
    return Object.freeze({setInventory,setFreezeState,setHammerState,setSandState});
  }
  return Object.freeze({order,badgeValue,mount});
})();
if(typeof module!=='undefined'&&module.exports)module.exports=workshopToolbar;
