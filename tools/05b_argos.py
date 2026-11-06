# Translates tools/i18n_en.json into data/i18n/<lang>.js with Argos Translate (open source, runs locally).
# Usage: python -I 05b_argos.py <gameDir> <cacheDir> [lang ...]. Existing translations are kept.
import json,os,re,subprocess,sys,zipfile
G,CACHE=sys.argv[1],sys.argv[2]
os.environ.setdefault("ARGOS_DEVICE_TYPE","cpu")
import argostranslate.package as P, argostranslate.translate as T
index=json.load(open(os.path.join(CACHE,'argos_index.json')))
links={x['to_code']:x['links'][0] for x in index if x['from_code']=='en'}
L={'de':'de','es':'es','fr':'fr','it':'it','pt':'pt','nl':'nl','pl':'pl','ro':'ro','sv':'sv','da':'da','fi':'fi','el':'el','cs':'cs','sk':'sk','hu':'hu','bg':'bg','sl':'sl','et':'et','lv':'lv','lt':'lt','ga':'ga','ru':'ru','uk':'uk','tr':'tr','ar':'ar','hi':'hi','bn':'bn','zh':'zh','ja':'ja','ko':'ko','id':'id','vi':'vi','th':'th'}
want=sys.argv[3:] or list(L)
en=json.load(open(os.path.join(G,'tools/i18n_en.json')))
ph=lambda s:sorted(re.findall(r'\{\w+\}',s))
def prot(s):
    return re.sub(r'\{(\w+)\}',lambda m:'{'+m.group(1)+'}',s)
for code in want:
    pf=os.path.join(G,'data/i18n',code+'.js');d={}
    if os.path.exists(pf):
        d=json.loads(re.search(r'FL_I18N_LOAD\("\w+",(.*)\);\s*$',open(pf,encoding='utf8').read(),re.S).group(1))
    todo=[s for s in en if s not in d]
    if not todo: print(code,'complete',flush=True);continue
    mp=os.path.join(CACHE,'en_'+code+'.argosmodel')
    # Download to a temporary name and rename only once the archive checks out, so an interrupted run can never leave a bad model behind.
    if os.path.exists(mp) and not zipfile.is_zipfile(mp): os.remove(mp)
    if not os.path.exists(mp):
        part=mp+'.part'
        subprocess.run(['curl','-sSL','--retry','5','--retry-delay','5','-C','-','-o',part,links[L[code]]],check=True)
        if not zipfile.is_zipfile(part): os.remove(part);print(code,'bad download, skipped',flush=True);continue
        os.rename(part,mp)
    P.install_from_path(mp)
    tr=T.get_translation_from_codes('en',L[code])
    bad=0
    for s in todo:
        try:
            r=tr.translate(s).strip()
            if r and ph(r)==ph(s): d[s]=r
            else:
                # Protect placeholders by splitting around them, translating the fragments only.
                parts=re.split(r'(\{\w+\})',s);r=''.join(p if p.startswith('{') else (tr.translate(p.strip()) and (' ' if p[:1]==' ' else '')+tr.translate(p.strip())+(' ' if p[-1:]==' ' else '') if p.strip() else p) for p in parts).strip()
                if r and ph(r)==ph(s): d[s]=r
                else: bad+=1
        except Exception as e:
            bad+=1
    out={k:d[k] for k in en if k in d}
    os.makedirs(os.path.dirname(pf),exist_ok=True)
    open(pf,'w',encoding='utf8').write('FL_I18N_LOAD(%s,%s);\n'%(json.dumps(code),json.dumps(out,ensure_ascii=False,separators=(',',':'))))
    print(code,len(out),'/',len(en),'fail',bad,flush=True)
    # Models stay in the cache directory so that later string additions do not download them again.
    try:
        for p in P.get_installed_packages(): p.uninstall()
    except Exception as e: pass
print('DONE',flush=True)
