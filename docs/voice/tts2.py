import json,urllib.request,base64,sys,wave,time,subprocess,re
sys.path.insert(0,'/tmp')
exec(open('/tmp/tts.py').read().split("which=")[0])  # reuse keys, MODEL, CALLS
VOICE={'Agent':'Charon'}
def tts(text,voice,out):
    body={"contents":[{"parts":[{"text":text}]}],"generationConfig":{"responseModalities":["AUDIO"],"speechConfig":{"voiceConfig":{"prebuiltVoiceConfig":{"voiceName":voice}}}}}
    for k in keys:
        try:
            req=urllib.request.Request(f'https://generativelanguage.googleapis.com/v1beta/models/{MODEL}:generateContent?key={k}',data=json.dumps(body).encode(),headers={'Content-Type':'application/json'})
            d=json.load(urllib.request.urlopen(req,timeout=180))
            pcm=base64.b64decode(d['candidates'][0]['content']['parts'][0]['inlineData']['data'])
            with wave.open(out,'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(24000); w.writeframes(pcm)
            return True
        except urllib.error.HTTPError as e: print('  key fail',e.code,e.read()[:120])
    return False
for cid in sys.argv[1:]:
    cv,turns=CALLS[cid]
    for who,voice in (('Agent','Charon'),('Caller',cv)):
        lines=[t for s,t in turns if s==who]
        ok=tts('\n\n...\n\n'.join(lines),voice,f'/tmp/audio/{cid}-{who}.wav')
        print(cid,who,len(lines),'ok' if ok else 'FAIL'); time.sleep(21)
