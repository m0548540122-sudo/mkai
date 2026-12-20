import json,subprocess,sys
sys.path.insert(0,'/tmp'); from split import split
exec(open('/tmp/tts.py').read().split("keys=")[0])
CALLS=eval(open('/tmp/tts.py').read().split("CALLS=")[1].split("\nwhich=")[0])
out={}
for cid,(cv,turns) in CALLS.items():
    segs={w:split(f'/tmp/audio/{cid}-{w}.wav',sum(1 for s,_ in turns if s==w)) for w in ('Agent','Caller')}
    idx={'Agent':0,'Caller':0}
    inputs=[];filters=[];t=0.25;timing=[]
    for n,(who,text) in enumerate(turns):
        a,b=segs[who][idx[who]]; idx[who]+=1
        seg=f'/tmp/audio/seg-{cid}-{n}.wav'
        subprocess.run(['ffmpeg','-y','-hide_banner','-loglevel','error','-i',f'/tmp/audio/{cid}-{who}.wav','-af',f'atrim={a}:{b},asetpts=PTS-STARTPTS,silenceremove=start_periods=1:start_threshold=-40dB:stop_periods=-1:stop_duration=0.3:stop_threshold=-38dB:stop_silence=0.22',seg],check=True)
        d=float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',seg],capture_output=True,text=True).stdout)
        gap=0.15 if who=='Agent' else 0.45
        if n: t+=gap
        inputs+=['-i',seg]
        filters.append(f'[{n}:a]adelay={int(t*1000)}|{int(t*1000)}[s{n}]')
        timing.append([round(t,2),round(t+d,2)]); t+=d
    mix=''.join(f'[s{n}]' for n in range(len(turns)))+f'amix=inputs={len(turns)}:normalize=0,apad=pad_dur=0.3,loudnorm=I=-16:TP=-1.5[out]'
    subprocess.run(['ffmpeg','-y','-hide_banner','-loglevel','error',*inputs,'-filter_complex',';'.join(filters)+';'+mix,'-map','[out]','-ar','24000','-ac','1','-c:a','libmp3lame','-b:a','64k',f'/tmp/audio/out/{cid}.mp3'],check=True)
    out[cid]=timing
    print(cid,round(t,1),'s',timing)
json.dump(out,open('/tmp/audio/out/timing.json','w'))
