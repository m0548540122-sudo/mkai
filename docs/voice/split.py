import subprocess,re,sys,json
def silences(f):
    o=subprocess.run(['ffmpeg','-hide_banner','-i',f,'-af','silencedetect=noise=-35dB:d=0.25','-f','null','-'],capture_output=True,text=True).stderr
    st=[float(x) for x in re.findall(r'silence_start: ([\d.]+)',o)]; en=[float(x) for x in re.findall(r'silence_end: ([\d.]+)',o)]
    dur=float(re.search(r'Duration: (\d+):(\d+):([\d.]+)',o).group(3))+60*int(re.search(r'Duration: (\d+):(\d+)',o).group(2))
    return list(zip(st,en)),dur
def split(f,n):
    sil,dur=silences(f)
    inner=[(s,e) for s,e in sil if s>0.05 and e<dur-0.05]
    cuts=sorted(sorted(inner,key=lambda x:x[1]-x[0],reverse=True)[:n-1])
    bounds=[0]+[(s+e)/2 for s,e in cuts]+[dur]
    segs=[]
    for a,b in zip(bounds,bounds[1:]):
        # trim leading/trailing silence inside the segment
        s0=a; s1=b
        for s,e in sil:
            if s<=a+0.01<e: s0=e
            if s<b-0.01<=e+0.01 and s>a: s1=s
        segs.append((round(max(a,s0-0.03),3),round(min(b,s1+0.08),3)))
    return segs
if __name__=='__main__':
    print(split(sys.argv[1],int(sys.argv[2])))
