(() => {
  'use strict';
  const roles = {bg:'背景',surface:'面板',text:'正文',muted:'次要文字',accent:'强调',syntax:'语法',success:'新增',danger:'删除'};
  const art = {dusk:'art/dusk.svg',ink:'art/ink.svg',ocean:'art/ocean.svg',grove:'art/grove.svg',dune:'art/dune.svg',city:'art/city.svg'};
  const keys = Object.keys(roles);
  const presets = [
    ['dusk','暮色山岚','201E32 302D46 F5F2FF B2ADC9 C2AAFF FFC6A5 84E2BA FF97AA'],
    ['ink','水墨江南','F6F6F0 E7EDE7 203832 5C716C 116259 704584 196341 AB3443'],
    ['ocean','深海蓝鲸','101F36 192F4C E3F4FF 9EB5CF 69CEFF CEB5FF 62E4CB FF97A8'],
    ['grove','抹茶山谷','F3F5E9 E4EBD7 223823 536B54 3F671D 834E12 16643C A9373F'],
    ['dune','敦煌流金','301E22 472F30 FFF2DA D3B9A8 FFD187 A6D7E7 A6E4AC FFA995'],
    ['city','霓虹山城','170F2A 2A1C43 F5ECFF B8A5D2 FF9DE0 87DCFF 5FE6BF FF8D95']
  ].map(([id,name,colors]) => {
    const values=colors.split(' ');
    return {id,name,opacity:98,...Object.fromEntries(keys.map((key,i)=>[key,'#'+values[i]]))};
  });
  function cleanName(name) {
    if (typeof name!=='string') return '';
    return Array.from(name.replace(/[\u0000-\u001f\u007f-\u009f\u2028-\u202e\u2066-\u2069\ud800-\udfff]/gu,' ').trim()).slice(0,28).join('').trimEnd();
  }
  function normalize(raw) {
    const name=cleanName(raw?.name);
    if (!name) throw new TypeError('缺少主题名称');
    const opacity=Number.isInteger(raw.opacity) && raw.opacity>=40 && raw.opacity<=100 ? raw.opacity : 98;
    const id=typeof raw.id==='string' && Object.hasOwn(art,raw.id) ? raw.id : 'custom';
    const theme={id,name,opacity};
    for (const key of keys) {
      if (typeof raw[key]!=='string' || !/^#[a-f\d]{6}$/i.test(raw[key])) throw new TypeError('请检查'+roles[key]+'色值');
      theme[key]=raw[key].toUpperCase();
    }
    return theme;
  }
  function convert(text) {
    const data=JSON.parse(text);
    if (data?.format!=='tintshell-v1') throw new TypeError('需要彩壳配色文件');
    return normalize(data.theme);
  }
  function serialize(theme) {
    return JSON.stringify({format:'tintshell-v1',theme:normalize(theme)},null,2);
  }
  function inspect(theme) {
    const rows=keys.slice(2).map(key=>{
      const ratio=Math.min(...[theme.bg,theme.surface].map(bg=>SkinColor.contrast(bg,theme[key])));
      const threshold=key==='muted'?3:4.5;
      return {key,label:roles[key],threshold,ratio,ok:ratio>=threshold};
    });
    return {rows,failed:rows.filter(row=>!row.ok).length};
  }
  const api={roles,art,keys,presets,cleanName,normalize,serialize,convert,inspect};
  globalThis.TintPalette=api;
  if (typeof module!=='undefined') module.exports=api;
})();
