// Editor and assistant color data. No filesystem, process or network access.
(() => {
  'use strict';
  function zed(t,vs) {
    const style={
      background:t.bg,'surface.background':t.surface,'elevated_surface.background':t.surface,
      'panel.background':t.bg,'element.background':t.surface,'element.selected':t.accent+'38',
      text:t.text,'text.muted':t.muted,'text.placeholder':t.muted,'text.accent':t.accent,
      'border.focused':t.accent,border:t.muted+'44','editor.background':t.bg,
      'editor.foreground':t.text,'editor.line_number':t.muted,'editor.active_line_number':t.accent,
      'editor.gutter.background':t.bg,'editor.active_line.background':t.accent+'12',
      'terminal.background':t.bg,'terminal.foreground':t.text,created:t.success,
      deleted:t.danger,error:t.danger,success:t.success,warning:t.syntax,
      syntax:{comment:{color:t.muted},keyword:{color:t.syntax},function:{color:t.accent},
        string:{color:t.success},type:{color:t.accent},number:{color:t.syntax},variable:{color:t.text}}
    };
    for (const [key,color] of Object.entries(vs.colors)) {
      if(key.startsWith('terminal.ansi')) {
        const suffix=key.slice('terminal.ansi'.length).replace(/^Bright/,'bright_').toLowerCase();
        style['terminal.ansi.'+suffix]=color;
      }
    }
    return {$schema:'https://zed.dev/schema/themes/v0.2.0.json',name:t.name,author:'TintShell',
      themes:[{name:t.name,appearance:vs.type,style}]};
  }
  function idea(t,vs) {
    const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&apos;');
    const option=(name,value)=>'<option name="'+name+'" value="'+value.slice(1).toLowerCase()+'"/>';
    const colors={CARET_COLOR:t.accent,CARET_ROW_COLOR:t.surface,LINE_NUMBERS_COLOR:t.muted,
      SELECTION_BACKGROUND:SkinColor.mix(t.bg,t.accent,.23),SELECTION_FOREGROUND:t.text,
      ADDED_LINES_COLOR:t.success,DELETED_LINES_COLOR:t.danger,MODIFIED_LINES_COLOR:t.syntax};
    const tokens={TEXT:t.text,DEFAULT_KEYWORD:t.syntax,DEFAULT_LINE_COMMENT:t.muted,
      DEFAULT_BLOCK_COMMENT:t.muted,DEFAULT_FUNCTION_DECLARATION:t.accent,
      DEFAULT_FUNCTION_CALL:t.accent,DEFAULT_CONSTANT:t.syntax,DEFAULT_STRING:t.success,DEFAULT_NUMBER:t.syntax};
    const parent=vs.type==='dark'?'Darcula':'Default';
    return '<scheme name="'+escape(t.name)+'" version="142" parent_scheme="'+parent+'">\n  <colors>\n'+
      Object.entries(colors).map(([k,v])=>'    '+option(k,v)).join('\n')+
      '\n  </colors>\n  <attributes>\n'+Object.entries(tokens).map(([k,v])=>
        '    <option name="'+k+'"><value>'+option('FOREGROUND',v)+
        (k==='TEXT'?option('BACKGROUND',t.bg):'')+'</value></option>').join('\n')+
      '\n  </attributes>\n</scheme>\n';
  }
  function build(target,theme) {
    const t=TintPalette.normalize(theme);
    const vs=JSON.parse(HostExports.build('vscode',t).content);
    const stem='tintshell-'+t.id+'-'+t.accent.slice(1).toLowerCase();
    if(target==='jetbrains')return {filename:stem+'.icls',mime:'application/xml;charset=utf-8',content:idea(t,vs)};
    if(target==='aider') {
      const values={
        'user-input-color':t.accent,'tool-output-color':t.muted,
        'tool-error-color':t.danger,'tool-warning-color':t.syntax,'assistant-output-color':t.text,
        'completion-menu-color':t.text,'completion-menu-bg-color':t.surface,
        'completion-menu-current-color':vs.colors['button.foreground'],
        'completion-menu-current-bg-color':t.accent
      };
      const content=Object.entries(values).map(([k,v])=>k+': "'+v+'"').join('\n')+'\n';
      return {filename:stem+'.aider.yml',mime:'application/yaml;charset=utf-8',content};
    }
    let result;
    if(target==='vscode-settings') result={'workbench.colorCustomizations':vs.colors,
      'editor.tokenColorCustomizations':{textMateRules:vs.tokenColors}};
    else if(target==='zed') result=zed(t,vs);
    else throw new Error('Unknown editor format');
    return {filename:stem+'-'+target+'.json',mime:'application/json;charset=utf-8',content:JSON.stringify(result,null,2)};
  }
  globalThis.EditorExports={build};
})();
