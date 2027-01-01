"""Gradient edge cases."""
from config import APP
import helpers  # noqa: F401
from playwright.sync_api import sync_playwright
import pathlib
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(APP)
    result=pg.evaluate('''(()=>{const out=[];$('orgMode').value='sort';$('orgSource').value='all';$('orgOwnedAll').checked=false;
    for(const mode of ['spectrum','rainbow','smooth','light']) for(const k of [1,2,3,8,22,37,38,50,60]) for(const rev of [false,true]){
      arr().w=k;arr().h=1;arr().cells={};$('orgSort').value=mode;$('orgPattern').value='columns';$('orgOverflow').value='compress';ui.reverse=rev;
      const p=gradientPlan(); if(p.ids.some(i=>!i)||new Set(p.ids).size!==p.ids.length||Object.keys(p.cells).length!==k) out.push([mode,k,rev,p.ids.length,Object.keys(p.cells).length]);}
    ui.reverse=false;$('orgSort').value='spectrum';$('orgSource').value='picked';ui.picked=new Set(['white-lily']);const e=gradientPlan();
    ui.picked=new Set(['red-amaryllis']);const one=gradientPlan();
    return [out,e.ids.length,e.note,one.ids]})()''')
    print(result, errs)
    assert result[0]==[] and result[1]==0 and result[3]==['red-amaryllis'] and not errs
