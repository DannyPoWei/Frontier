# 自製的簡易檢查：把遊戲實際寫入的資料，對照 firebase-rules.json 的欄位白名單、型別與長度（不是 Firebase 模擬器）
import json,collections,sys,os
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'lib'))
from pw import ROOT,OUT
R=json.load(open(os.path.join(ROOT,"firebase-rules.json")))["rules"]["evana"]
log=json.load(open(OUT+"/wlog.json"))
def spec(node):
    kids={k:v for k,v in node.items() if not k.startswith(".") and not k.startswith("$")}
    return kids,("$other" in node)
def chk(rule,val,path):
    v=rule.get(".validate");errs=[]
    if isinstance(val,dict):
        kids,closed=spec(rule)
        for k,x in val.items():
            if k in kids:errs+=chk(kids[k],x,path+"/"+k)
            elif closed:errs.append(f"{path}/{k} 不在規則允許的欄位內")
        import re
        m=re.search(r"hasChildren\(\[([^\]]*)\]\)",v or "")
        if m:
            for need in re.findall(r"'(\w+)'",m.group(1)):
                if need not in val:errs.append(f"{path} 缺少必要欄位 {need}")
    else:
        if v:
            if "isString()" in v and not isinstance(val,str):errs.append(f"{path} 應為字串：{val!r}")
            if "isNumber()" in v and not (isinstance(val,(int,float)) and not isinstance(val,bool)):errs.append(f"{path} 應為數字：{val!r}")
            import re
            for op,n in re.findall(r"length (<=|<) (\d+)",v):
                if isinstance(val,str) and not (len(val)<=int(n) if op=="<=" else len(val)<int(n)):errs.append(f"{path} 太長 {len(val)}>{n}")
            for op,n in re.findall(r"val\(\) (>=|<=) (\d+)",v):
                if isinstance(val,(int,float)) and not ((val>=int(n)) if op==">=" else (val<=int(n))):errs.append(f"{path} 超出範圍 {val}")
    return errs
bad=[];seen=collections.Counter()
for w in log:
    parts=w["p"].split("/");val=w["v"]
    if parts[0]!="evana":bad.append(("非 evana 路徑",w["p"]));continue
    parts=parts[1:];node=R;trail="evana"
    if val is None: seen["刪除 "+"/".join(p if i==0 else "*" for i,p in enumerate(parts))]+=1;continue
    ok=True
    for i,pt in enumerate(parts):
        kids,_=spec(node)
        if pt in kids:node=kids[pt]
        else:
            dyn=[k for k in node if k.startswith("$") and k!="$other"]
            if not dyn:bad.append(("規則沒有這個路徑",w["p"]));ok=False;break
            node=node[dyn[0]]
        trail+="/"+pt
    if not ok:continue
    seen["/".join(p if i==0 else "*" for i,p in enumerate(parts))]+=1
    e=chk(node,val,trail)
    if e:bad.append((w["p"],e))
for k,n in sorted(seen.items()):print(f"{n:4d}  {k}")
print("\n不符規則的寫入：",len(bad))
for b in bad[:12]:print(" ",b)
