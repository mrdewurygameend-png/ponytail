# Synthesizes the 25 s soundtrack from data.json: babble voices synced to captions + SFX. Writes audio.wav.
import json, wave, numpy as np
SR=44100; N=25*SR; out=np.zeros(N); D=json.load(open('data.json')); rng=np.random.default_rng(7)
def add(sig,t,g=1.0):
    i=int(t*SR); s=sig[:max(0,N-i)]; out[i:i+len(s)]+=s*g
def env(n,a=.01,r=.03):
    e=np.ones(n); A=int(a*SR); R=int(r*SR); e[:A]=np.linspace(0,1,A); e[-R:]*=np.linspace(1,0,R); return e
def tone(f0,d,vib=0,bright=8):
    t=np.arange(int(d*SR))/SR; f=f0*(1+vib*np.sin(2*np.pi*5.5*t)); ph=2*np.pi*np.cumsum(f)/SR
    return sum(np.sin(k*ph)/k for k in range(1,bright))
def lowpass(x,a): # one-pole, a in (0,1): smaller = darker
    y=np.zeros_like(x); acc=0.0
    for i in range(len(x)): acc+=a*(x[i]-acc); y[i]=acc
    return y
syl=lambda w:max(1,round(sum(c.isalpha() for c in w)/3))
# voices
for L in D['lines']:
    ws=L['w']
    for i,(w,tw) in enumerate(ws):
        nx=ws[i+1][1] if i+1<len(ws) else L['end']
        if L.get('sing'):
            d=(nx-tw)*.9; f=[262,294,330,392,349][i%5]; add(tone(f,d,vib=.02)*env(int(d*SR),.04,.15),tw,.13); continue
        for k in range(syl(w)):
            if L['who']=='STRANGER': f=95*(1+rng.uniform(-.05,.05))
            elif tw<5: f=210*(1+rng.uniform(-.25,.25))        # panicky
            elif tw<9.5: f=175                                 # deadpan monotone
            elif tw<21: f=230*(1+.1*k)                          # excited
            else: f=260*(1-.08*k)                               # pleading
            d=.11; add(tone(f,d)*env(int(d*SR)),tw+k*.13,.14)
# ambience (street scenes only)
n=lowpass(rng.standard_normal(17*SR),.02); add(n/np.abs(n).max(),0,.05)
for t0 in np.arange(.5,17,1.3):
    t=np.arange(int(.25*SR))/SR; add(np.sin(2*np.pi*4300*t)*(np.sin(2*np.pi*28*t)>0)*np.exp(-t*6),t0,.012)
t=np.arange(21*SR)/SR; add(np.sin(2*np.pi*170*t)+.5*np.sin(2*np.pi*173*t),0,.008)  # Billy hover hum
def whoosh(d=.3):
    x=rng.standard_normal(int(d*SR)); return lowpass(x,.15)*np.hanning(len(x))
for c in D['cuts']: add(whoosh(),c-.22,.5)
def blip(f1,f2,d): t=np.arange(int(d*SR))/SR; f=np.geomspace(f1,f2,len(t)); return np.sin(2*np.pi*np.cumsum(f)/SR)*env(len(t),.003,.02)
for n,tn in D['numbers']: add(blip(900,1100,.06),tn,.12)
for ic in D['icons']: add(blip(500,1500,.08),ic[1],.22)
for k,f in enumerate([1200,1500,1800]): add(blip(f,f,.07),10.3+k*.1,.15)          # Billy "???"
add(blip(300,700,.25),9.6,.12)                                                      # stranger "?"
# drama: boom + pad + fireworks
t=np.arange(int(2*SR))/SR; add(np.sin(2*np.pi*55*t*(1-.2*t))*np.exp(-t*2.2),17,.6)
t=np.arange(4*SR)/SR; pad=sum(np.sin(2*np.pi*f*t)+.3*np.sin(4*np.pi*f*t) for f in (110,131,165,220)); add(pad*np.linspace(.3,1,len(t)),17,.04)
for fw in D['fireworks']:
    t=np.arange(int(.4*SR))/SR; add(np.sin(2*np.pi*70*t)*np.exp(-t*9),fw[0],.3)
    cr=np.zeros(int(1.2*SR)); idx=rng.integers(0,len(cr),180); cr[idx]=rng.uniform(-1,1,180)*np.exp(-idx/SR*2.5); add(cr,fw[0]+.15,.35)
# freeze: record scratch + pews
x=rng.standard_normal(int(.35*SR)); t=np.arange(len(x))/SR; add(lowpass(x,.3)*np.sin(2*np.pi*np.cumsum(np.geomspace(900,80,len(x)))/SR)*np.hanning(len(x)),21,.6)
for tp,sz in D['pews']: add(blip(1800,250,.22*sz+.05),tp,.3*sz)
out[int(25*SR)-200:]*=np.linspace(1,0,200)  # declick the hard cut
out=np.clip(out/ max(1,np.abs(out).max()/.9),-1,1)
w=wave.open('audio.wav','wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out*32767).astype('<i2').tobytes()); w.close()
