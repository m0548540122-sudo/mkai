import json,urllib.request,base64,sys,wave,time
keys=[k for i,k in enumerate(json.load(open('/root/.sec/gkeys.json'))) if i in (0,2)]
MODEL='gemini-3.8-flash-tts'
CALLS={
 'barber':('Puck',[('Agent','היי, ערב טוב! הגעתם למספרת השכונה. איך אפשר לעזור?'),('Caller','יש תור לתספורת מחר?'),('Agent','יש מחר בארבע. לרשום על שמך?'),('Caller','כן, יוסי.'),('Agent','קבעתי, יוסי. שלחתי לך אישור באס אם אס. נתראה מחר!')]),
 'dental':('Kore',[('Agent','בוקר טוב, מרפאת השיניים. במה אפשר לעזור?'),('Caller','יש לי כאב חזק והלחי נפוחה.'),('Agent','זה דחוף. יש תור פנוי היום בתשע. לקבוע לך?'),('Caller','כן, רחל.'),('Agent','קבעתי, רחל, היום בתשע. הודעתי לצוות שזה דחוף.')]),
 'pizza':('Fenrir',[('Agent','ערב טוב, פיצריית הפינה! משלוח או איסוף?'),('Caller','משלוח. שתי משפחתיות, זיתים ופטריות.'),('Agent','רשמתי. לאיזו כתובת?'),('Caller','הגפן שתים עשרה.'),('Agent','ההזמנה כבר במטבח. אצלך תוך כארבעים דקות. בתיאבון!')]),
 'bikes':('Orus',[('Agent','צהריים טובים, חנות האופניים. במה אפשר לעזור?'),('Caller','הבלם האחורי חורק. אפשר לתקן היום?'),('Agent','יש לנו מקום היום בשש. לרשום אותך?'),('Caller','כן, דוד.'),('Agent','רשמתי, דוד, היום בשש. נתראה!')]),
}
which=sys.argv[1:] or list(CALLS)
for cid in which:
    caller_voice,turns=CALLS[cid]
    style=('Israeli Hebrew phone call, natural and lively. The Agent is a warm, confident, quick receptionist who answers instantly with no hesitation; '
          'the Caller sounds like a regular person on the phone. Keep pauses between speakers very short.')
    body={
          "contents":[{"parts":[{"text":t,"speechMetadata":{"speaker":s}} for s,t in turns]}],
          "generationConfig":{"responseModalities":["AUDIO"],"speechConfig":{"multiSpeakerVoiceConfig":{"speakerVoiceConfigs":[
        {"speaker":"Agent","voiceConfig":{"prebuiltVoiceConfig":{"voiceName":"Charon"}}},
        {"speaker":"Caller","voiceConfig":{"prebuiltVoiceConfig":{"voiceName":caller_voice}}}]}}}}
    done=False
    for k in keys:
        try:
            req=urllib.request.Request(f'https://generativelanguage.googleapis.com/v1beta/models/{MODEL}:generateContent?key={k}',data=json.dumps(body).encode(),headers={'Content-Type':'application/json'})
            d=json.load(urllib.request.urlopen(req,timeout=180))
            json.dump({k2:v for k2,v in d.items() if k2!='candidates'}|{'parts_meta':[{kk:vv for kk,vv in p.items() if kk!='inlineData'} for p in d['candidates'][0]['content']['parts']]},open(f'/tmp/audio/{cid}.meta.json','w'),ensure_ascii=False)
            part=d['candidates'][0]['content']['parts'][0]['inlineData']
            pcm=base64.b64decode(part['data'])
            with wave.open(f'/tmp/audio/{cid}.wav','wb') as w:
                w.setnchannels(1); w.setsampwidth(2); w.setframerate(24000); w.writeframes(pcm)
            print(cid,'ok',part.get('mimeType'),round(len(pcm)/48000,1),'s'); done=True; break
        except urllib.error.HTTPError as e: print(cid,'key fail',e.code,e.read()[:150])
        except Exception as e: print(cid,'err',str(e)[:120])
    time.sleep(21)
