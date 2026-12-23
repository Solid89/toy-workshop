"""Every sound effect, mixed from real recordings: wood, glass, bells, ratchets, rope, a toy train, a barrel of bubbles and a small orchestra.
All of them go into one file, the sheet, with a list of where each begins and ends.
  python noises.py SOUNDS_DIR OUT_DIR [names]   (names: only measure these, without writing the sheet)"""
import sys, json, os
import orchestra; orchestra.SND = sys.argv[1] if len(sys.argv) > 1 else orchestra.SND
from score import *
AIR = 'vcsl/Aerophones/Edge-blown Aerophones/'; SKIN = 'vcsl/Membranophones/Struck Membranophones/'; MISC = 'vsco/Miscellania Raw/Misc 1/'; OCEAN = 'vcsl/Membranophones/Other Membranophones/Ocean Drum/OceanDrum_Sus_2_Mid.wav'; FALL = 'vsco/Brass/OldTrombone/Fall/Trombone_Fall_'
def moving(x, curve, hop=.012):
    """Filters x with a shape that changes over time: curve(t 0..1, frequencies) gives the gain of each frequency."""
    H = int(hop*SR); W = H*4; w = np.hanning(W+1)[:W]; n = len(x); y = np.zeros((n+W, x.shape[1])); f = np.fft.rfftfreq(W, 1/SR); pad_ = np.concatenate([x, np.zeros((W, x.shape[1]))])
    for i in range(0, n, H): y[i:i+W] += np.fft.irfft(np.fft.rfft(pad_[i:i+W]*w[:, None], axis=0)*curve(i/n, f)[:, None], W, axis=0)
    return y[:n]/2
def band(f0, f1, wide=.55): return lambda t, f: np.exp(-((np.log2(np.maximum(f, 20)/(f0*(f1/f0)**t)))/wide)**2/2)
VOWEL = {'a':(850,1610,2900),'e':(610,1900,2700),'i':(300,2400,3200),'o':(500,900,2600),'u':(340,800,2500),'m':(260,900,2000)}
class Fx:
    def __init__(s, seconds): s.m = Mix(seconds, 0); s.T = seconds
    def rec(s, path, at=0, gain=1, pan=0, rate=1, a=0, b=9, fade=.05, rise=.002, low=None, high=None, send=.12, back=False):
        """A recording, from a to b seconds of it, at another speed if wanted, evened to the same loudness first."""
        x = sample(path)[int(a*SR):int(b*SR)]; x = shift(x, rate) if rate != 1 else x; x = x.copy(); x = x[::-1].copy() if back else x
        if low: x = sosfilt(butter(2, low, fs=SR, output='sos'), x, axis=0)
        if high: x = sosfilt(butter(2, high, 'high', fs=SR, output='sos'), x, axis=0)
        n, r = min(len(x), int(fade*SR)), min(len(x), int(rise*SR)); x[len(x)-n:] *= (np.cos(np.linspace(0, math.pi, n))*.5+.5)[:, None]; x[:r] *= np.linspace(0, 1, r)[:, None]; s.m.add(x*(.1/loud(x)), at, gain, pan, send); return s
    def note(s, name, m, at=0, dur=.3, vel=.75, gain=1, pan=0, send=.2, ring=None): s.m.play(name, m, at, dur, vel, gain, pan, send, ring=ring); return s
    def run(s, name, ms, at, step, dur=.3, vel=.7, gain=1, pan=0, spread=.4, grow=0, send=.25, ring=None):
        for i, m in enumerate(ms): s.note(name, m, at+(i*step if not callable(step) else step(i)), dur, min(1, vel+grow*i), gain, pan+spread*(i/max(1, len(ms)-1)-.5), send, ring)
        return s
    def air(s, at, dur, f0, f1, gain=1, pan=0, peak=.5, wide=.55, send=.15):
        """Moving air: the ocean drum's hiss through a gliding filter."""
        x = moving(sample(OCEAN)[int(.6*SR):][:int(dur*SR)], band(f0, f1, wide)); t = np.linspace(0, 1, len(x)); e = np.where(t < peak, (t/peak)**1.6, ((1-t)/(1-peak))**1.4); x = x*e[:, None]; s.m.add((x*(.1/loud(x))).astype('float32'), at, gain, pan, send); return s
    def say(s, at, tune, vowels, gain=1, pan=0, who='harmonica', small=1.28, wobble=.25, rate=6.5, send=.1):
        """The robot's voice: a mouth organ note bent along a tune and shaped by a mouth. tune: (seconds, note) points, None for a breath."""
        T_ = tune[-1][0]; n = int(T_*SR); t = np.arange(n)/SR; pts = [(a, m) for a, m in tune if m]; m = np.interp(t, [a for a, _ in pts], [q for _, q in pts])+wobble*np.sin(2*math.pi*rate*t)*np.minimum(1, t/.12); base = round(float(np.mean([q for _, q in pts]))); src = tone(who, base, 0, 3.0).mean(1); src = src[int(.12*SR):]; L = len(src)-1
        pos = np.cumsum(2**((m-base)/12)); span = L-int(.1*SR); pos = np.where((pos//span)%2 == 0, pos%span, span-pos%span)+int(.05*SR); x = np.interp(pos, np.arange(L+1), src)[:, None]; vt = [a for a, _ in vowels]; F = np.array([VOWEL[v] for _, v in vowels])*small
        def mouth(q, f): now = q*T_; fs = [np.interp(now, vt, F[:, k]) for k in range(3)]; return sum(g*np.exp(-((f-c)/(90+c*.09))**2/2) for c, g in zip(fs, (1, .8, .45)))+.05
        x = moving(x, mouth); e = np.ones(n); off = [(tune[i][0], tune[i+1][0] if i+1 < len(tune) else T_) for i, q in enumerate(tune) if q[1] is None]
        for a, b in off: e *= 1-np.clip((t-a)/.02, 0, 1)*np.clip((b-t)/.015+.0, 0, 1)
        e *= np.minimum(1, t/.018)*np.minimum(1, (T_-t)/.05); x = x*e[:, None]; s.m.add((np.repeat(x, 2, 1)*(.1/loud(x))).astype('float32'), at, gain, pan, send); return s
    def out(s, level, size=(1.0, 5600)):
        y = s.m.out(False, size); y = sosfilt(butter(2, 45, 'high', fs=SR, output='sos'), y, axis=0); y = y*(10**(level/20)/loud(y)); e = np.abs(y).max(1); on = np.nonzero(e > 1.2e-3)[0]; y = y[max(0, on[0]-40):on[-1]+1]; f = min(len(y), int(.06*SR)); y[len(y)-f:] *= (np.cos(np.linspace(0, math.pi, f))*.5+.5)[:, None]
        from scipy.ndimage import minimum_filter1d, uniform_filter1d
        g = np.minimum(1, .92/(np.abs(y).max(1)+1e-9)); w = int(.002*SR); g = uniform_filter1d(minimum_filter1d(g, 2*w+1), w) if g.min() < 1 else g; return y*g[:, None]
def scene(abc, key, bpm, play, meter='4/4', tail=1.4):
    b = Band(Tune(abc, key, meter=meter), bpm, tail=tail); play(b); return b.m
FX = {}; HEAR = {}
def fx(name, seconds, level):
    def keep(f): FX[name] = (f, seconds, level); return f
    return keep
WB = V('Woodblock/'); CJ = V('Cajon/'); AN = V('Anvil/'); RT = V('Ratchet/'); FX_ = V('Flexatone/'); GU = V('Guiro/'); MT = V('Mark Trees/Legacy/'); TR = V('Triangles/'); SC = V('Suspended Cymbal 1/'); SL = V('Slapstick/'); CB = V('Cabasa/'); CL = V('Claves/'); BT = V('Bell Tree/Stroke/BellTree_Stroke_')
# ----- touching the board -----
fx('pick', .22, -23)(lambda s: s.rec(WB+'wood_click_pp_rr1.wav', 0, .8, rate=.82, b=.12).note('kalimba', 79, .012, .06, .5, .5, ring=.08))
fx('put', .22, -23)(lambda s: s.rec(CJ+'Cajon_hit2_pp_rr1.wav', 0, 1, rate=1.35, b=.16).rec(WB+'wood_click_pp_rr2.wav', .004, .5, rate=.7, b=.1))
fx('tick', .1, -33)(lambda s: s.rec(CL+'Claves1_Hit_v1_rr1_Mid.wav', 0, 1, rate=.7, b=.06, fade=.03))
fx('bump', .2, -22)(lambda s: s.rec(V('Slit Drum/LogDrumLo_MedM_v1_rr1_Sum.wav'), 0, 1, rate=.9, b=.18).rec(CJ+'Cajon_hit1_mp_rr1.wav', 0, .6, b=.15))
fx('tap', .2, -23)(lambda s: s.rec(WB+'wood_click_pp_rr3.wav', 0, 1, rate=1.05, b=.12).rec(CJ+'Cajon_hit3_p_rr1.wav', 0, .45, rate=1.2, b=.1))
fx('swish', .4, -25)(lambda s: s.air(0, .3, 700, 3800, 1, peak=.45))
fx('open', .6, -21)(lambda s: s.air(0, .28, 500, 2600, .7, peak=.6).run('kalimba', (72,79,84), .06, .05, .15, .6, .9, ring=.3))
fx('close', .5, -23)(lambda s: s.run('kalimba', (79,72), 0, .055, .12, .55, .9, ring=.25).air(.02, .22, 2200, 500, .45, peak=.3))
fx('warn', .5, -21)(lambda s: s.note('glock', 88, 0, .1, .6, ring=.2).note('glock', 88, .13, .1, .7, ring=.25).rec(WB+'wood_click_mp.wav', 0, .5, rate=1.3, b=.08))
fx('rush', .3, -23)(lambda s: s.rec(CB+'Cabasa1_Rub_v2_rr1_Mid.wav', 0, .6, rate=1.5, b=.3).air(0, .24, 500, 2400, .9, peak=.55))
fx('chute', .55, -19)(lambda s: s.air(0, .26, 420, 3000, .9, peak=.72).rec(V('Shaker, Small/Mid_ShakerDouble_Up_rr1.wav'), .02, .4, rate=1.2).rec(V('Slit Drum/LogDrumHi_MedM_v1_rr1_Sum.wav'), .2, .9, rate=1.12, b=.2).rec(CJ+'Cajon_hit2_mp_rr1.wav', .2, .5, rate=1.25, b=.15))
fx('note', 1.4, -17)(lambda s: s.note('marimba', 72, 0, .5, .85, 1, ring=.6).note('chimes', 84, .004, .4, .7, .5, .2, ring=.8, send=.35).note('glock', 96, .006, .2, .55, .22, -.2, ring=.9, send=.4))
fx('chord', 1.6, -18)(lambda s: s.run('harp', (60,64,67,72,76), 0, .022, .6, .7, .8, ring=.8).run('chimes', (72,76,79), .06, .03, .5, .6, .5, ring=.9).note('glock', 96, .1, .3, .5, .2, .2, ring=1))
# ----- what the blocks do -----
@fx('crate', 1.0, -15)
def _(s):
    s.rec(SL+'slapstick_quiet_rr1.wav', 0, .8, rate=.8, b=.25).rec(CJ+'Cajon_hit1_f_rr1.wav', 0, .9, b=.25)
    for i, (t, r, f) in enumerate(((.07,.9,'wood_click_f_rr1'),(.13,.7,'wood_click_f_rr2'),(.2,1.1,'wood_click_mp'),(.28,.62,'wood_click3_vl1'),(.37,.95,'wood_click2_mp'),(.48,.75,'wood_click_mp'))): s.rec(WB+f+'.wav', t, .55-.06*i, (-.4, .4)[i%2], r, b=.14)
fx('melt', .9, -18)(lambda s: s.rec(MISC+'glass_break3.wav', 0, .75, rate=1.5, b=.3, fade=.2).run('kalimba', (91,86), .16, .09, .08, .5, .5, ring=.12).rec(MISC+'bubbles.wav', .12, .4, rate=1.6, b=.5, fade=.2))
@fx('unlock', 1.1, -16)
def _(s): s.rec(MISC+'metal_hit3.wav', 0, .5, rate=1.6, b=.12, fade=.06).rec(MISC+'metal_hit5.wav', .09, .65, rate=1.35, b=.16, fade=.08).rec(CL+'Claves2_Hit_v2_rr1_Mid.wav', .09, .4, rate=.6, b=.1).run('chimes', (79,84), .2, .09, .3, .7, .8, ring=.6)
@fx('door', 1.0, -16)
def _(s): s.rec(RT+'Ratchet2_Slow_rr1_Mid.wav', 0, .7, rate=1.5, b=.55, fade=.05).rec(MISC+'chain_grind.wav', 0, .35, rate=1.3, b=.5, fade=.1, high=300).rec(CJ+'Cajon_hit1_f_rr2.wav', .42, 1, rate=.85, b=.3).rec(SKIN+'Frame Drum/HDrumL_HitMuted_v2_rr1_Sum.wav', .42, .7, rate=.8, b=.3).note('chimes', 79, .46, .3, .6, .5, ring=.5)
@fx('screw', .7, -18)
def _(s): s.rec(RT+'Ratchet1_Crank_rr1_Mid.wav', 0, .9, rate=1.7, b=.5, fade=.05).rec(MISC+'metal_hit7.wav', .33, .7, .1, 1.7, b=.2, fade=.12).note('glock', 91, .35, .1, .6, .4, ring=.25)
@fx('unwrap', .8, -18)
def _(s): s.rec(CB+'Cabasa1_Rub_v2_rr2_Mid.wav', 0, .9, -.2, .75, b=.4).rec(V('Shaker, Small/Mid_ShakerHighFaster_Down_rr1.wav'), .12, .6, .2, .9, b=.3).air(0, .4, 2600, 5200, .7, peak=.3).run('glocks', (84,88,91), .3, .05, .1, .6, .5, ring=.4)
@fx('dip', .9, -17)
def _(s): s.rec(MISC+'bubbles2.wav', .04, .9, rate=1.15, b=.7, fade=.25).rec(SKIN+'Conga/Conga_HitFM_v2_rr1_Sum.wav', 0, .8, rate=1.5, b=.12, fade=.08).run('kalimba', (74,79,83), .22, .07, .1, .6, .6, ring=.25)
@fx('turn', .45, -20)
def _(s): s.rec(RT+'Ratchet2_Crank_v1_rr1_Mid.wav', 0, .8, rate=1.5, b=.22, fade=.05).rec(WB+'wood_click_mp.wav', .14, .8, rate=.8, b=.12).air(0, .16, 600, 1800, .4)
@fx('press', .55, -18)
def _(s): s.rec(CJ+'Cajon_hit2_f_rr1.wav', 0, 1, rate=1.1, b=.16).rec(MISC+'metal_hit2.wav', .015, .35, rate=1.8, b=.1, fade=.05).note('marimba', 72, .02, .12, .85, 1.0, ring=.18).rec(WB+'wood_click_mp.wav', .012, .9, rate=1.1, b=.1).rec(RT+'Ratchet1_Fast_rr1_Mid.wav', .1, .5, rate=1.5, b=.35, fade=.08)
@fx('oneway', .3, -22)
def _(s): s.rec(RT+'Ratchet1_Slow_rr1_Mid.wav', 0, .9, rate=1.3, b=.18, fade=.04).rec(CL+'Claves2_Hit_v1_rr1_Mid.wav', .08, .6, b=.08)
@fx('flip', .55, -19)
def _(s): s.air(0, .2, 900, 2600, .5, peak=.6).rec(WB+'wood_click2_mp.wav', .15, .8, rate=1.2, b=.1).run('kalimba', (76,83), .12, .07, .1, .6, .8, ring=.25)
@fx('doll', .8, -18)
def _(s): s.rec(WB+'wood_click3_vl2.wav', 0, 1, rate=.62, b=.2).rec(V('Slit Drum/LogDrumHi_MedM_v2_rr1_Sum.wav'), .01, .8, rate=1.35, b=.2).run('psaltery', (76,81,84), .1, .08, .15, .7, .8, ring=.35)
@fx('gold', 1.4, -18)
def _(s): s.rec(TR+'Triangle1_Roll_rr1_Mid.wav', 0, .4, rate=1.1, b=.6, fade=.4).run('glock', (84,88,91,96), .02, .06, .2, .7, .7, ring=.7).run('chimes', (72,79), .02, .1, .4, .7, .5, ring=.7)
@fx('rope', .7, -19)
def _(s): s.note('pizzc', 55, 0, .2, .9, .8).note('pizza', 67, .05, .15, .8, 1.0, .2).note('pizza', 74, .1, .15, .7, .7, -.2).rec(GU+'Legacy/guiro_short2.wav', 0, .7, rate=.8, b=.3).air(.08, .25, 700, 2200, .4)
@fx('ready', .8, -20)
def _(s): s.run('kalimba', (79,86), 0, .1, .15, .7, 1, ring=.4).note('glocks', 98, .1, .1, .5, .3, .2, ring=.4)
@fx('bonus', 1.3, -17)
def _(s):
    for i in range(6): s.rec(CL+('Claves1_Hit_v2_rr1_Mid.wav', 'Claves2_Hit_v2_rr1_Mid.wav')[i%2], i*.055, .3+.05*i, (-.3, .3)[i%2], 1+.08*i, b=.08)
    s.run('glock', (79,84,88,91), .3, .07, .2, .75, .8, ring=.6).run('harp', (67,72,76,79), .3, .07, .3, .7, .6, ring=.5)
@fx('alarm', 1.0, -15)
def _(s):
    for i in range(11): s.rec(V('Agogo Bells/Agogo_High_v2_rr1_Mid.wav'), i*.062, .6+.25*(i%2), (-.15, .15)[i%2], 1.9 if i%2 else 1.75, b=.14, fade=.08)
    s.rec(RT+'Ratchet1_Fast_rr1_Mid.wav', 0, .35, rate=1.4, b=.8, fade=.1)
fx('calmed', .9, -18)(lambda s: s.rec(V('Agogo Bells/Agogo_High_v1_rr1_Mid.wav'), 0, .5, rate=1.8, b=.12).run('kalimba', (84,79,76,72), .06, .07, .15, .65, .9, ring=.4))
# ----- her tools -----
@fx('hammer', 1.5, -11)
def _(s):
    s.air(0, .17, 350, 1900, .55, peak=.8).rec(AN+'Anvil_Hit2_v2_rr1_Mid.wav', .15, .75, rate=.92, b=.7, fade=.4, send=.25).rec(SL+'slapstick_rr1.wav', .15, .6, rate=.7, b=.25).rec(BDL[0], .15, .9, rate=1.5, b=.3, fade=.15).rec(CJ+'Cajon_hit1_fff_rr1.wav', .15, .8, b=.3)
    for i, (t, r) in enumerate(((.24,.9),(.31,.68),(.37,1.15),(.46,.8),(.56,1),(.68,.72),(.83,.9))): s.rec(WB+('wood_click_f_rr1','wood_click3_vl1','wood_click2_mp')[i%3]+'.wav', t, .42-.045*i, (-.5, .5)[i%2], r, b=.13)
    s.rec(MISC+'brick_scrape2.wav', .2, .3, rate=1.3, b=.5, fade=.3)
@fx('freeze', 2.6, -14)
def _(s):
    s.rec(BT+'1_Mid.wav', .05, .55, .2, 1.05, b=2, fade=1, send=.4).rec(SC+'susCymb1_bow_13.wav', 0, .35, -.2, 1.25, b=2, fade=1.2, rise=.3, send=.4).air(0, .9, 900, 6500, .5, peak=.7, wide=.7)
    for i in range(9): s.rec(MISC+f'glass_break{1+i%7 if i%7 else ""}.wav', .06+i*.075+(i*7%4)*.012, .34, (i*5%9)/4-1, 1.7+.12*(i%4), b=.12, fade=.09)
    s.run('glock', (100,96,91,88,84), .1, .09, .3, .5, .5, ring=1.2, send=.5).run('chimes', (76,83,88), .5, .13, .5, .55, .5, ring=1, send=.5)
@fx('thaw', 2.2, -16)
def _(s): s.rec(MISC+'glass_break4.wav', 0, .5, rate=1.25, b=.4, fade=.25).rec(MISC+'bubbles.wav', .22, .7, b=1.5, fade=.6).rec(MISC+'bubbles4.wav', .5, .4, .2, 1.2, b=1, fade=.5).run('harp', (60,64,67,71,72,76,79,83,84), .2, .075, .3, .6, .9, spread=.8, ring=.7, send=.35).run('kalimba', (91,96,88,93), .35, .21, .06, .5, .5, spread=1, ring=.15)
@fx('sand', 1.7, -15)
def _(s): s.rec(V('Shaker, Small/Mid_Shaker_Roll_Fast_rr1.wav'), 0, .8, rate=1.05, b=1.1, fade=.25).air(0, 1.05, 2200, 6000, .5, peak=.75).run('marimba', [60+q for q in (0,2,4,5,7,9,11,12,14,16,17,19)], .04, .078, .08, .55, .75, grow=.03, ring=.12).run('chimes', (79,84,88), 1.02, .07, .4, .8, .9, ring=.7, send=.35)
# ----- clocks, winning and losing -----
fx('tock1', .3, -19)(lambda s: s.rec(CL+'Claves2_Hit_v2_rr1_Mid.wav', 0, 1, rate=.92, b=.14).rec(WB+'wood_click_mp.wav', 0, .5, rate=1.25, b=.1))
fx('tock2', .3, -19)(lambda s: s.rec(CL+'Claves2_Hit_v2_rr1_Mid.wav', 0, 1, rate=.72, b=.16).rec(WB+'wood_click_mp.wav', 0, .5, rate=.95, b=.1))
@fx('win', 3.0, -12)                                           # the toy is wound up, sings, and the workshop train answers
def _(s):
    s.rec(RT+'Ratchet1_Crank_rr1_Mid.wav', 0, .35, rate=1.7, b=.3, fade=.08).run('harp', (53,57,60,65,69,72,77,81), .05, .032, .4, .7, .7, spread=.8, ring=.8, send=.3)
    for t, ms in ((.36, (65,69,72)), (.54, (65,69,72)), (.63, (67,70,74)), (.81, (69,72,77))): [s.note('trumpetx' if t < .8 else 'trumpet', m, t, .1 if t < .8 else .75, .8, .4, .15, .3) for m in ms[1:]]; s.note('hornx' if t < .8 else 'horn', ms[0]-12, t, .1 if t < .8 else .75, .8, .5, -.2, .3); s.note('glock', ms[2]+12, t, .2, .7, .4, .3, .4)
    s.rec(CRASHQ, .81, .4, .1, b=1.6, fade=1.1).rec(TIMP, .81, .55, 0, b=1, fade=.6).rec(AIR+'Train Whistle, Toy/Main_TrainLow_Double-001.wav', 1.2, .5, .35, 1.12, b=1.5, fade=.2, send=.35)
CRASHQ = P('cymbal-crash1_mp_rr1.wav'); TIMP = SKIN+'Timpani 1/Hit/Timpani3_Hit_v3_rr1_Sum.wav'
@fx('fail', 3.4, -13)                                          # the clockwork runs down, its spring lets go and the band gives up
def _(s):
    t = 0
    for i in range(7): s.rec(RT+'Ratchet2_Slow_rr1_Mid.wav', t, .55, (-.2, .2)[i%2], 1.25-.09*i, a=.0, b=.07, fade=.03); t += .055+.026*i
    s.rec(FX_+'flexatone_slap1.wav', t, .4, .1, .85, b=.6, fade=.3).rec(CJ+'Cajon_hit1_f_rr1.wav', t, .5, rate=.8, b=.3); t += .28
    for i, m in enumerate((62, 61, 60)): s.note('trombone', m-12, t+i*.36, .3, .8, .85, -.1, .25).note('trumpetmute', m, t+i*.36, .28, .7, .4, .2, .25)
    s.rec(FALL+'B2_1.wav', t+1.08, 1, 0, 2**(0/12), b=1.7, fade=.5, send=.25).rec(SKIN+'Timpani 1/Hit/Timpani1_Hit_v2_rr1_Sum.wav', t+1.08, .5, b=.9, fade=.5)
fx('star1', 1.2, -15)(lambda s: s.rec(CJ+'Cajon_hit2_f_rr1.wav', 0, .5, rate=.9, b=.2).note('chimes', 77, 0, .5, .85, 1, ring=.6, send=.35).note('glock', 89, 0, .3, .7, .5, ring=.6, send=.35).note('harp', 65, 0, .4, .8, .6))
fx('star2', 1.2, -14)(lambda s: s.rec(CJ+'Cajon_hit2_f_rr2.wav', 0, .5, rate=1, b=.2).note('chimes', 81, 0, .5, .9, 1, ring=.6, send=.35).note('glock', 93, 0, .3, .75, .5, ring=.6, send=.35).run('harp', (65,69), 0, .02, .4, .8, .6))
fx('star3', 1.8, -12)(lambda s: s.rec(CJ+'Cajon_hit1_f_rr1.wav', 0, .6, b=.25).rec(CRASHQ, 0, .3, b=1.5, fade=1.2).note('chimes', 84, 0, .7, 1, 1, ring=.9, send=.4).note('glock', 96, 0, .5, .85, .55, ring=1, send=.4).run('harp', (65,69,72,77), 0, .02, .5, .85, .6, ring=.8).rec(MT+'windchimes_fastAsc1.wav', .05, .3, .3, b=1.3, fade=.8))
@fx('cheer', 5.2, -12)                                         # three stars: the whole toy band
def _(s):
    s.m = scene('"F"c2=Bc d2c2|"Bb"d2f2 "C7"g2e2|"F"f8|', 'F', 184, lambda b: (b.tune('trumpetx', 0, .85, bars=[(0,2)], gain=.75, pan=.1, send=.3), b.tune('trumpet', 0, .85, bars=[(2,3)], gain=.8, pan=.1, send=.35), b.tune('xylo', 0, .8, gain=.6, pan=-.2), b.tune('glock', 1, .7, gain=.4, pan=.3, send=.4), b.tune('clarinetx', 0, .7, bars=[(0,2)], gain=.5, pan=-.3, below=True), b.bass('tubax', '1 . 5 .', 29, .85, gain=.85), b.comp('hornx', '. x . x', 50, 67, 3, .6, bars=[(0,2)], gain=.45, pan=-.25), b.pad('horn', 53, 69, 3, .7, bars=[(2,3)], gain=.5, pan=-.2, send=.35), b.drum(BD, 'x . x .', .6, gain=.6), b.drum(SN5, 'o.oo x.oo', .5, bars=[(0,2)], gain=.45), b.one(P('cymbal-crash1_mf_rr1.wav'), 8, .75, .6, .1), b.one(TIMP, 8, .8, .6), b.one(MT+'windchimes_fastAsc1.wav', 8, .6, .4, .3), b.comp('harpf', '1 2 3 4 5 6 7 8', 53, 72, 3, .7, bars=[(2,3)], gain=.5, pan=.3, send=.4)))
    claps(s, 1.6, 2.6, .5)
SN5 = [P('Snare2-HitSN_v5_rr1_Sum.wav'), P('Snare2-HitSN_v5_rr2_Sum.wav')]
def claps(s, at, dur, gain, people=11, seed=4):
    r = random.Random(seed)
    for k in range(people):
        t = r.random()*.35; p = r.uniform(-.8, .8); q = r.uniform(.88, 1.12); step = r.uniform(.17, .25)
        while t < dur: s.rec(V(f'Claps/Clap_rr{1+r.randrange(6)}.wav'), at+t, gain*(1-t/dur)**.7*r.uniform(.5, 1)*.5, p, q, b=.18, fade=.1, send=.3); t += step*r.uniform(.92, 1.08)
fx('nice', 2.4, -14)(lambda s: s.run('marimba', (65,69,72), 0, .11, .1, .75, .9, ring=.3).run('clarinetx', (65,69,72), 0, .11, .1, .7, .6).note('marimba', 77, .36, .5, .85, 1, ring=.6).note('clarinet', 77, .36, .5, .75, .6).run('harp', (53,60,65,69,72), .36, .02, .5, .75, .6, ring=.8).note('glock', 89, .36, .4, .7, .4, ring=.9, send=.4))
@fx('sad', 2.4, -15)
def _(s):
    for i, m in enumerate((67, 66)): s.note('harmon', m, i*.42, .34, .75, .9, .1, .25).note('bassoonx', m-24, i*.42, .3, .7, .7, -.2)
    s.note('harmon', 65, .84, .85, .8, 1, .1, .3).note('bassoon', 41, .84, .85, .6, .6, -.2).note('pizzb', 41, .84, .4, .8, .8)
@fx('slip', 1.1, -19)
def _(s): s.rec(GU+'Legacy/guiro_short3.wav', 0, .6, rate=.6, b=.4, fade=.1).rec(GU+'Legacy/guiro_short4.wav', .34, .5, rate=.72, b=.4, fade=.1).run('glocks', (89,86,88,85), .08, .17, .1, .5, .8, ring=.25)
@fx('drop', 1.7, -15)
def _(s): s.run('glock', (100,98,95,91,88,84,79,76), 0, .075, .1, .6, .7, spread=.6, ring=.3).air(0, .7, 3400, 500, .35, peak=.2).rec(CJ+'Cajon_hit2_mp_rr1.wav', .72, .8, rate=.8, b=.25).rec(MISC+'glass_break6.wav', .73, .5, rate=1.3, b=.6, fade=.4).note('kalimba', 60, .73, .3, .7, .6, ring=.4)
@fx('heartbreak', 3.2, -12)
def _(s):
    for t, g in ((0,1),(.19,.7),(.62,1),(.81,.7)): s.rec(BD[0], t, g*.8, rate=1.35, b=.25, fade=.12).rec(SKIN+'Frame Drum/HDrumL_HitMuted_v2_rr1_Sum.wav', t, g*.5, rate=.9, b=.25)
    s.rec(MISC+'glass_break.wav', 1.12, .8, b=1.1, fade=.6, send=.3).rec(MISC+'glass_break5.wav', 1.16, .5, .3, 1.2, b=.8, fade=.5).note('violins', 76, 1.45, .42, .7, .6, -.2, .4).note('violins', 74, 1.83, .42, .65, .6, -.2, .4).note('violins', 72, 2.2, .75, .6, .6, -.2, .4)
    s.note('cellos', 57, 1.45, .8, .6, .5, .2, .4).note('cellos', 53, 2.2, .75, .6, .5, .2, .4).run('harp', (69,65,60,57), 2.2, .06, .5, .6, .5, ring=.6)
@fx('mend', 3.0, -14)
def _(s):
    s.air(0, .6, 500, 3200, .35, peak=.8).run('harp', (57,60,64,65,69,72,76,77,81,84), .1, .05, .4, .65, .9, spread=.8, ring=.9, send=.35).run('chimes', (77,81,84), .62, .07, .6, .8, .8, ring=.9, send=.4).note('violins', 72, .6, 1.2, .6, .4, -.2, .4).note('violas', 65, .6, 1.2, .6, .35, .2, .4)
    for t in (1.0,1.19,1.62,1.81): s.rec(BD[0], t, .55, rate=1.4, b=.22, fade=.12)
fx('heart1', 1.0, -17)(lambda s: s.rec(BD[0], 0, .6, rate=1.5, b=.2).run('harp', (69,72,76), 0, .03, .3, .7, 1, ring=.5).note('glock', 93, .05, .2, .6, .4, ring=.5))
# ----- the map -----
@fx('roll', .9, -20)
def _(s):
    for i in range(6): s.rec(CB+('Cabasa1_Hit_rr1_Mid.wav','Cabasa1_Hit_rr2_Mid.wav')[i%2], i*.13, .5 if i%3 else .8, 0, .8, b=.14).rec(MISC+('metal_hit1.wav','metal_hit4.wav')[i%2], i*.13+.05, .22, (-.2, .2)[i%2], 1.3, b=.08, fade=.05)
    s.rec(MISC+'chain_loop.wav', 0, .12, b=.8, fade=.2, high=500)
fx('whistle', 1.8, -17)(lambda s: s.rec(AIR+'Train Whistle, Toy/Main_TrainLow_Double-001.wav', 0, 1, 0, 1.08, b=1.9, fade=.3, send=.35))
fx('hop', .5, -19)(lambda s: s.say(0, [(0,69),(.09,76),(.2,83)], [(0,'u'),(.1,'i'),(.2,'i')], .8).air(0, .22, 600, 2400, .4).note('pizzv', 72, 0, .1, .8, .6))
fx('land', .7, -17)(lambda s: s.rec(CJ+'Cajon_hit1_f_rr2.wav', 0, 1, b=.25).rec(MISC+'metal_hit9.wav', .02, .3, rate=1.5, b=.2, fade=.12).run('kalimba', (79,84), .06, .08, .1, .65, .6, ring=.3))
fx('brake', .8, -20)(lambda s: s.rec(MISC+'brick_scrape.wav', 0, .5, rate=1.9, b=.6, fade=.25, high=700).rec(SC+'susCymb1_bow_7.wav', 0, .5, rate=1.5, b=.7, fade=.3).rec(MISC+'metal_hit6.wav', .42, .3, rate=1.4, b=.2, fade=.12))
@fx('tumble', 1.5, -16)
def _(s): s.say(0, [(0,76),(.1,82),(.3,79),(.62,60)], [(0,'o'),(.12,'a'),(.6,'u')], .9, wobble=.6, rate=9).rec(CJ+'Cajon_hit1_fff_rr2.wav', .68, .9, b=.3).rec('vsco/Miscellania Raw/Misc 2/spoons_fun.wav', .7, .45, .2, 1.1, b=.55, fade=.3).rec(MISC+'metal_hit11.wav', .74, .35, -.3, 1.3, b=.4, fade=.3).rec(WB+'wood_click2_mp.wav', .95, .4, .3, .8, b=.12)
# ----- prizes -----
@fx('gift', 2.2, -14)
def _(s): s.rec(CB+'Cabasa1_Rub_v2_rr1_Mid.wav', 0, .6, -.2, .8, b=.35).air(0, .35, 2400, 5000, .5, peak=.4).rec(MT+'windchimes_fastAsc1.wav', .18, .45, .2, b=1.6, fade=.8, send=.3).run('chimes', (72,76,79,84), .26, .075, .4, .75, .9, ring=.8, send=.35).run('harp', (60,64,67,72), .26, .075, .4, .7, .6, ring=.7)
@fx('coins', 1.2, -17)
def _(s):
    for i in range(8): s.rec((FING[0], TR+'Triangle1_HitM_v1_rr2_Mid.wav', TR+'Triangle1_Hit_v1_rr1_Mid.wav')[i%3], i*.062+(i*3%4)*.008, .6-.04*i, (i*5%7)/3-1, 1.0+.09*(i*3%5), b=.35, fade=.25)
    s.note('glock', 88, .46, .2, .7, .5, ring=.4)
fx('coin', .5, -19)(lambda s: s.rec(FING[0], 0, .8, rate=1.15, b=.4, fade=.3).note('glock', 95, 0, .1, .6, .4, ring=.25))
fx('peg', .16, -22)(lambda s: s.rec(CL+'Claves1_Hit_v2_rr1_Mid.wav', 0, 1, rate=.85, b=.09).rec(CJ+'Cajon_hit3_p_rr1.wav', 0, .4, rate=1.6, b=.08))
fx('whirl', 1.0, -19)(lambda s: s.rec(RT+'Ratchet2_Fast_rr1_Mid.wav', 0, .5, rate=1.1, b=.7, fade=.4).air(0, .75, 350, 1700, .8, peak=.4).say(0, [(0,64),(.2,74),(.38,81)], [(0,'u'),(.35,'i')], .35))
@fx('prize', 2.8, -13)
def _(s):
    for t, m in ((0,72),(.12,76),(.24,79),(.42,84)): s.note('trumpetx' if t < .4 else 'trumpet', m, t, .09 if t < .4 else .65, .8, .5, .15, .3).note('xylo', m, t, .1, .8, .7, -.2).note('glock', m+12, t, .2, .7, .4, .3, .4)
    s.run('harp', (48,55,60,64,67,72,76), .42, .025, .5, .75, .7, ring=.9).note('tubax', 36, .42, .3, .8, .6).rec(CRASHQ, .42, .35, b=1.6, fade=1.2).rec(MT+'windchimes_asc1.wav', .5, .3, .3, b=1.8, fade=.9); claps(s, .6, 1.5, .3, 6)
fx('scrape', .5, -21)(lambda s: s.rec(MISC+'brick_scrape2.wav', 0, .6, rate=2.0, b=.35, fade=.1, high=900).rec(CB+'Cabasa1_Rub_v1_rr1_Mid.wav', 0, .7, rate=1.6, b=.35).air(0, .32, 3000, 5000, .5))
fx('found', 1.2, -15)(lambda s: s.rec(WB+'wood_click3_vl2.wav', 0, .5, rate=.9, b=.12).run('kalimba', (76,84,88), .02, .085, .2, .8, 1, ring=.5).run('glock', (88,96,100), .02, .085, .2, .6, .5, ring=.6, send=.35))
fx('nothing', .7, -19)(lambda s: s.note('pizza', 64, 0, .15, .75, 1).note('pizza', 57, .15, .2, .75, 1).note('pizzc', 45, .15, .2, .6, .5).air(0, .3, 900, 300, .4, peak=.2).rec(WB+'wood_click3_vl1.wav', .15, .4, rate=.6, b=.14))
@fx('chest', 3.6, -12)
def _(s):
    s.rec(MISC+'metal_hit5.wav', 0, .5, rate=1.2, b=.2, fade=.1).rec(MISC+'metal_hit3.wav', .11, .5, rate=1.05, b=.2, fade=.1).rec(GU+'Guiro_Slow_rr2_Mid.wav', .24, .5, rate=.55, b=.9, fade=.15).rec(GU+'Legacy/guiro_long.wav', .3, .3, rate=.48, b=.7, fade=.15).rec(CJ+'Cajon_hit1_f_rr1.wav', .84, .7, rate=.7, b=.35)
    s.rec(MT+'windchimes_slowAsc1.wav', .8, .5, .1, 1.1, b=2.4, fade=1, send=.4).run('harpf', (53,57,60,65,69,72,77,81,84,89), .86, .055, .5, .75, .8, spread=.9, ring=1.1, send=.4).run('chimes', (77,81,84,89), 1.42, .05, .8, .85, .7, ring=1, send=.45).note('violins', 77, 1.4, 1.2, .7, .4, -.2, .4).note('violas', 69, 1.4, 1.2, .7, .35, .2, .4).note('horn', 53, 1.4, 1.1, .7, .45, 0, .35)
fx('shelve', 1.1, -17)(lambda s: s.rec(CJ+'Cajon_hit2_mp_rr2.wav', 0, 1, rate=.95, b=.2).rec(WB+'wood_click_pp_rr1.wav', .03, .5, rate=.6, b=.12).run('chimes', (79,84), .09, .1, .3, .7, .7, ring=.6))
fx('stamp', .7, -14)(lambda s: s.air(0, .14, 600, 1800, .4, peak=.8).rec(CJ+'Cajon_hit1_fff_rr1.wav', .11, 1, rate=.95, b=.25).rec(SL+'slapstick_quiet_rr2.wav', .11, .5, rate=.65, b=.2).note('kalimba', 84, .14, .1, .6, .4, ring=.3))
fx('sticker', .6, -17)(lambda s: s.rec(CB+'Cabasa1_Rub_v1_rr2_Mid.wav', 0, .7, rate=1.4, b=.25).rec(SL+'slapstick_quiet_rr1.wav', .2, .5, rate=1.2, b=.15).run('kalimba', (84,88), .22, .06, .1, .65, .7, ring=.3))
fx('dress', .8, -18)(lambda s: s.rec(CB+'Cabasa1_Rub_v2_rr2_Mid.wav', 0, .6, rate=.9, b=.3).air(0, .3, 1200, 3600, .6).run('pizzv', (72,76,79), .16, .06, .1, .7, .8).note('glocks', 91, .3, .1, .6, .5, ring=.4))
fx('buy', 1.1, -16)(lambda s: s.rec(RT+'Ratchet2_Crank_v1_rr2_Mid.wav', 0, .5, rate=1.5, b=.2, fade=.05).rec(MISC+'metal_hit2.wav', .14, .4, rate=1.4, b=.15).rec(FING[0], .2, .8, b=.7, fade=.4).note('glock', 91, .2, .2, .7, .5, ring=.5).note('glock', 96, .28, .2, .7, .5, ring=.6))
@fx('love', 2.6, -14)
def _(s): s.run('harp', (62,66,69,74,78,81,86), 0, .06, .5, .65, 1, spread=.9, ring=1, send=.4).run('chimes', (78,81,86), .42, .1, .7, .7, .7, ring=.9, send=.45).note('violins', 78, .4, 1.1, .6, .45, -.2, .45).note('violins', 74, .4, 1.1, .6, .35, .1, .45).note('cellos', 50, .4, 1.1, .6, .45, .2, .4).rec(MT+'windchimes_fastAsc1.wav', .3, .22, .3, b=1.5, fade=.8)
fx('kiss', .9, -17)(lambda s: s.rec(MISC+'bubbles4.wav', 0, .8, rate=2.2, a=.05, b=.2, fade=.03).air(0, .07, 1500, 3500, .5).run('glocks', (90,93,98), .1, .06, .2, .6, .7, ring=.5, send=.4))
# ----- a new part of the world -----
@fx('drumroll', 2.4, -14)
def _(s): s.rec(P('Snare2-rollSN_v3_rr1_Sum.wav'), 0, 1.4, b=2.0, fade=.08, rise=.6).rec(SKIN+'Timpani 1/Roll/Timpani3_Roll_v3_rr1_Sum.wav', 0, .4, b=2.0, fade=.1, rise=.7).rec(P('susCymb1-cresc-Median_v1.wav'), 0, .5, b=2.4, fade=.4)
@fx('section', 7.2, -11.5)
def _(s):
    s.m = scene('"C7"z4 c>cc2|"F"f3c "Bb"d2f2|"C7"g3e "F"f2a2|"F"a8|', 'F', 150, lambda b: (b.tune('trumpetx', 0, .85, bars=[(0,3)], gain=.6, pan=.12, send=.3), b.tune('trumpet', 0, .85, bars=[(1,4)], gain=.7, pan=.12, send=.35), b.tune('horn', -1, .8, bars=[(1,4)], gain=.6, pan=-.2, send=.35), b.tune('glock', 1, .7, bars=[(1,4)], gain=.4, pan=.3, send=.4), b.tune('trombone', -1, .7, bars=[(1,4)], gain=.45, pan=-.1, below=True, send=.3), b.bass('tuba', '1 - 5 -', 29, .8, bars=[(1,4)], gain=.7), b.pad('violinsf', 65, 84, 3, .7, bars=[(1,4)], gain=.45, pan=-.25, send=.4), b.comp('harpf', '1 2 3 4 3 2 3 2', 53, 74, 3, .7, bars=[(1,3)], gain=.45, pan=.3, send=.35), b.comp('harpf', '1 2 3 4 5 6 7 8 9 10 11 12 - - - -'.replace('10','7').replace('11','8').replace('12','9'), 53, 72, 3, .75, bars=[(3,4)], gain=.5, pan=.3, send=.4), b.drum(BD, 'x...x...', .7, bars=[(1,3)], gain=.7), b.drum(SN5, 'x.ooxxoo', .55, bars=[(1,3)], gain=.5), b.one(P('Snare2-rollSN_v3_rr1_Sum.wav'), 0, .6, .5, .1, long=1.6), b.one(P('susCymb1-cresc-Short_v1.wav'), .2, .6, .4, .2, long=1.6), b.one(P('cymbal-crash1_mf_rr1.wav'), 4, .7, .55, .1), b.one(P('cymbal-crash1_ff_rr1.wav'), 12, .75, .6, .1), b.one(TIMP, 4, .8, .6), b.one(TIMP, 12, .85, .7), b.one(MT+'windchimes_asc1.wav', 12, .6, .45, .3)))
    claps(s, 4.9, 2.1, .4, 9)
@fx('world', 15.0, -10.5)
def _(s):
    s.m = scene('"C7"z8|"F"c2=Bc d2c2|"F7"f3c A2c2|"Bb"d2f2 "Bdim"g2f2|"F/C"a2f2 "D7"^f2a2|"Gm7"b2g2 "C7"e2g2|"F"f8|', 'F', 128, lambda b: (b.tune('trumpet', 0, .9, bars=[(1,7)], gain=.75, pan=.12, send=.35), b.tune('violinsf', 0, .85, bars=[(1,7)], gain=.7, pan=-.25, send=.4), b.tune('horn', -1, .85, bars=[(1,7)], gain=.6, pan=-.15, send=.35), b.tune('piccolo', 1, .7, bars=[(3,7)], gain=.3, pan=.3, send=.3), b.tune('glock', 1, .75, bars=[(1,7)], gain=.4, pan=.35, send=.4), b.tune('trombone', -1, .75, bars=[(1,7)], gain=.5, below=True, send=.3), b.bass('tuba', '1 - 5 -', 29, .85, bars=[(1,7)], gain=.75), b.bass('basses', '1 - 5 -', 29, .8, bars=[(1,7)], gain=.45), b.pad('horn', 53, 70, 3, .7, bars=[(3,7)], gain=.35, pan=-.2, send=.35), b.pad('violas', 57, 76, 3, .7, bars=[(1,7)], gain=.35, pan=.25, send=.4), b.comp('harpf', '1 2 3 4 5 4 3 2', 53, 74, 3, .7, bars=[(1,6)], gain=.45, pan=.35, send=.35), b.comp('harpf', '1 2 3 4 5 6 7 8 9 - - - - - - -', 53, 72, 3, .8, bars=[(6,7)], gain=.55, pan=.3, send=.4), b.comp('tubular', 'x - - - - - - -', 60, 77, 1, .7, bars=[(1,2),(6,7)], gain=.5, pan=-.3, send=.45), b.drum(BD, 'x...x...', .75, bars=[(1,6)], gain=.75), b.drum(SN5, 'x.ooxxoo', .6, bars=[(1,6)], gain=.5), b.one(P('Snare2-rollSN_v5_rr1_Sum.wav'), 0, .7, .55, .1, long=1.85), b.one(SKIN+'Timpani 1/Roll/Timpani3_Roll_v3_rr1_Sum.wav', 0, .7, .6, 0, long=1.85), b.one(P('susCymb1-cresc-Median_v1.wav'), 0, .7, .5, .2, long=2.4), b.one(P('cymbal-crash1_ff_rr1.wav'), 4, .75, .6, .1), b.one(P('cymbal-crash1_mf_rr1.wav'), 12, .7, .5, -.1), b.one(P('cymbal-crash1_ff_rr2.wav'), 24, .8, .7, .1), b.one(TIMP, 4, .85, .7), b.one(TIMP, 24, .9, .8), b.one(MT+'windchimes_asc1.wav', 24, .6, .5, .3), b.one(BT+'3_Mid.wav', 24.5, .55, .35, -.3)))
    claps(s, 11.4, 3.4, .45, 13)
fx('boom', 1.7, -13)(lambda s: s.rec(BDL[0], 0, 1, rate=.95, b=.9, fade=.5, send=.4).rec(SKIN+'Timpani 1/Hit/Timpani1_Hit_v3_rr3_Sum.wav', 0, .6, b=.8, fade=.5, send=.35).rec(P('cymbal-crash1_pp_rr1.wav'), .02, .8, rate=1.2, b=1.2, fade=.9).rec(SL+[f for f in sorted(os.listdir(os.path.join(orchestra.SND, SL))) if f.endswith('.wav')][0], .0, .7, rate=.7, b=.3, fade=.2, send=.4))
@fx('crackle', 1.5, -19)
def _(s):
    r = random.Random(8)
    for i in range(26): t = r.random()**1.3*1.1; s.rec((WB+'wood_click_pp_rr1.wav', CL+'Claves1_Hit_v1_rr1_Mid.wav', TR+'Triangle1_HitFM_v1_rr1_Mid.wav')[i%3], t, .5*(1-t/1.4), r.uniform(-1, 1), r.uniform(1.5, 2.4), b=.09, fade=.06, send=.3)
    s.rec(MT+'windchimes_random.wav', 0, .4, b=1.4, fade=.9)
fx('rocket', 1.1, -19)(lambda s: s.air(0, .85, 700, 4200, 1, peak=.75, wide=.35).say(0, [(0,72),(.8,91)], [(0,'u'),(.8,'i')], .5, who='ocarina', wobble=.3, rate=14))
def applause(s): claps(s, 0, 3.3, 1, 18, 9)
fx('applause', 3.6, -15)(applause)
fx('curtain', 1.6, -17)(lambda s: s.air(0, 1.2, 500, 2600, .8, peak=.5, wide=.8).rec(MISC+'chain_loop.wav', 0, .25, rate=1.6, b=1.1, fade=.4, high=900).rec(P('susCymb1-cresc-Short_v1.wav'), 0, .4, b=1.6, fade=.3).run('harp', (53,57,60,65,69,72,77,81), .55, .045, .3, .6, .6, ring=.6))
fx('party', 1.3, -15)(lambda s: s.say(0, [(0,70),(.14,75),(.62,74)], [(0,'e'),(.6,'a')], .9, wobble=.1, small=1.5).rec(CB+'Cabasa1_Rub_v1_rr1_Mid.wav', 0, .3, rate=1.2).rec(MT+'windchimes_fastAsc1.wav', .5, .4, b=.8, fade=.5))
fx('jingle', 1.3, -17)(lambda s: s.rec('vsco/Miscellania Raw/Misc 2/sleighbell1_shake1.wav', 0, 1, b=1.1, fade=.4))
# ----- the robot -----
H = 'harmonica'
fx('bot_hey', .8, -17)(lambda s: s.say(0, [(0,72),(.12,79),(.3,81),(.5,74)], [(0,'e'),(.2,'e'),(.45,'i')]).rec(MISC+'metal_hit13.wav', .02, .15, rate=2, b=.1))
fx('bot_wow', .9, -17)(lambda s: s.say(0, [(0,69),(.22,81),(.38,82),(.68,71)], [(0,'u'),(.25,'a'),(.66,'u')], wobble=.3))
fx('bot_giggle', .9, -17)(lambda s: s.say(0, [(0,79),(.08,82),(.09,None),(.16,78),(.24,81),(.25,None),(.32,77),(.4,80),(.41,None),(.48,75),(.62,80)], [(0,'i'),(.16,'e'),(.32,'i'),(.55,'e')], wobble=.1))
fx('bot_hum', 1.4, -18)(lambda s: s.say(0, [(0,72),(.2,72),(.23,None),(.26,71),(.33,72),(.36,None),(.4,74),(.58,74),(.62,72),(.8,72),(.84,69),(1.1,69)], [(0,'m'),(.4,'u'),(.8,'m')], wobble=.25))
fx('bot_oops', .8, -17)(lambda s: s.say(0, [(0,78),(.1,79),(.16,None),(.21,74),(.3,71),(.5,66)], [(0,'a'),(.2,'o'),(.45,'u')], wobble=.15))
fx('bot_think', 1.0, -18)(lambda s: s.say(0, [(0,69),(.3,68),(.55,70),(.78,75)], [(0,'m'),(.4,'m'),(.7,'e')], wobble=.35, rate=4))
fx('bot_tickle', 1.1, -17)(lambda s: s.say(0, [(0,83),(.08,87),(.09,None),(.15,82),(.23,86),(.24,None),(.3,82),(.38,85),(.39,None),(.45,81),(.53,85),(.54,None),(.6,79),(.82,74)], [(0,'i'),(.2,'e'),(.5,'i'),(.75,'a')], wobble=.1).rec(FX_+'flexatone_fast.wav', .1, .12, b=.6, fade=.3))
fx('bot_yay', 1.2, -16)(lambda s: s.say(0, [(0,74),(.1,79),(.2,84),(.55,85),(.8,79)], [(0,'i'),(.15,'e'),(.6,'e'),(.75,'i')], wobble=.45, rate=8).run('kalimba', (79,84,88), .1, .08, .1, .7, .4, ring=.3))
fx('bot_dance', 1.5, -17)(lambda s: s.say(0, [(0,72),(.1,72),(.13,None),(.17,76),(.27,76),(.3,None),(.34,79),(.44,79),(.47,None),(.51,76),(.61,76),(.64,None),(.68,84),(1.0,84)], [(0,'o'),(.17,'a'),(.34,'e'),(.51,'a'),(.68,'i')], wobble=.15).rec(CLAP[0], .17, .3, b=.15).rec(CLAP[1], .51, .3, b=.15))
fx('bot_sad', 1.3, -18)(lambda s: s.say(0, [(0,74),(.3,72),(.6,69),(1.0,62)], [(0,'a'),(.4,'o'),(.9,'u')], wobble=.45, rate=5))
fx('bot_yawn', 1.6, -18)(lambda s: s.say(0, [(0,66),(.5,76),(.8,75),(1.35,60)], [(0,'o'),(.5,'a'),(.9,'a'),(1.3,'u')], wobble=.15, rate=3).air(.2, .9, 900, 500, .25))
fx('bot_love', 1.2, -17)(lambda s: s.say(0, [(0,72),(.18,79),(.45,81),(.9,78)], [(0,'o'),(.3,'a'),(.85,'u')], wobble=.4, rate=5.5).run('harp', (74,78,81,86), .15, .07, .2, .6, .5, ring=.5))
fx('bot_uhoh', .9, -17)(lambda s: s.say(0, [(0,72),(.16,73),(.2,None),(.28,78),(.55,76)], [(0,'a'),(.15,'a'),(.3,'o'),(.5,'o')], wobble=.1))
fx('bot_go', .8, -17)(lambda s: s.say(0, [(0,74),(.09,74),(.12,None),(.16,81),(.5,83)], [(0,'e'),(.16,'o'),(.45,'o')], wobble=.3))
# ----- what the toys in the bookcase say when they are tapped -----
def voice(name, T_, tune, vowels, level=-17, **kw): fx(name, T_, level)(lambda s: s.say(0, tune, vowels, **kw))
fx('t_bark', .9, -16)(lambda s: s.say(0, [(0,62),(.05,69),(.15,57),(.16,None),(.34,63),(.40,71),(.54,57)], [(0,'u'),(.05,'a'),(.15,'o'),(.34,'u'),(.40,'a'),(.54,'u')], who='bassoon', small=1.1, wobble=.1).air(0, .09, 1500, 700, .35, peak=.2).air(.34, .10, 1600, 700, .4, peak=.2))
voice('t_meow', 1.0, [(0,69),(.18,76),(.50,77),(.92,67)], [(0,'m'),(.12,'i'),(.35,'a'),(.7,'o'),(.92,'u')], who='oboe', small=1.35, wobble=.3)
voice('t_moo', 1.5, [(0,46),(.25,50),(.9,49),(1.4,43)], [(0,'m'),(.3,'u'),(.9,'u'),(1.4,'m')], who='tuba', small=.8, wobble=.12, rate=4)
fx('t_oink', .9, -17)(lambda s: s.say(0, [(0,55),(.08,60),(.18,52),(.19,None),(.32,56),(.42,63),(.56,52)], [(0,'o'),(.1,'i'),(.32,'o'),(.45,'i')], who='bassoon', small=1.05, wobble=1.6, rate=34).rec(GU+'Legacy/guiro_short2.wav', 0, .18, rate=.8, b=.16))
voice('t_baa', 1.1, [(0,64),(.12,67),(.8,66),(1.0,61)], [(0,'m'),(.12,'a'),(.9,'e')], who='oboe', small=1.05, wobble=.9, rate=9)
voice('t_neigh', 1.3, [(0,72),(.12,81),(.6,76),(1.2,62)], [(0,'i'),(.2,'e'),(.7,'e'),(1.2,'a')], who='clarinet', small=1.0, wobble=1.5, rate=13)
fx('t_quack', .8, -17)(lambda s: s.say(0, [(0,68),(.05,70),(.18,64),(.19,None),(.30,67),(.36,69),(.50,62)], [(0,'e'),(.08,'a'),(.18,'e'),(.32,'a'),(.5,'e')], who='oboe', small=1.2, wobble=.8, rate=30))
fx('t_tweet', 1.1, -19)(lambda s: s.say(0, [(0,91),(.06,96),(.12,92),(.13,None),(.20,93),(.27,98),(.34,92),(.35,None),(.44,96),(.52,100),(.60,95),(.68,99),(.78,92)], [(0,'i'),(.8,'i')], who='piccolo', small=1.6, wobble=.7, rate=22))
voice('t_roar', 1.3, [(0,43),(.15,50),(.6,48),(1.2,36)], [(0,'o'),(.2,'a'),(.8,'a'),(1.2,'o')], who='trombone', small=.82, wobble=1.1, rate=25)
fx('t_squeak', .7, -20)(lambda s: s.say(0, [(0,86),(.08,92),(.16,87),(.17,None),(.28,88),(.38,95),(.50,86)], [(0,'i'),(.5,'i')], who='soprano', small=1.6, wobble=.3))
voice('t_hoot', 1.3, [(0,64),(.18,65),(.19,None),(.34,64),(.44,66),(.95,62)], [(0,'u'),(1,'u')], -18, who='ocarina', small=1, wobble=.12)
fx('t_ribbit', .9, -17)(lambda s: s.say(0, [(0,50),(.14,57),(.16,None),(.24,56),(.36,64)], [(0,'o'),(.14,'i'),(.24,'e'),(.36,'i')], who='bassoon', small=.95, wobble=1.3, rate=40).rec(GU+'Legacy/guiro_short2.wav', 0, .3, rate=1.1, b=.3))
voice('t_buzz', 1.2, [(0,57),(.3,60),(.6,56),(.9,61),(1.15,58)], [(0,'i'),(.6,'e'),(1.1,'i')], -20, who='violins', small=1.3, wobble=.5, rate=38)
fx('t_bubbles', 1.1, -20)(lambda s: [s.say(a, [(0,m),(.07,m+9)], [(0,'u'),(.07,'o')], who='ocarina', small=1.4, gain=.8+.2*(i%2), pan=(i%3-1)*.3, wobble=0) for i, (a, m) in enumerate(((0,70),(.11,76),(.20,72),(.33,79),(.41,74),(.54,81),(.66,77),(.80,84)))] and s)
fx('t_horn', .8, -17)(lambda s: [s.note('trumpetx', m, a, d, .8, .8) for a, d in ((0,.12),(.2,.3)) for m in (65,69)] and s)
fx('t_siren', 1.5, -19)(lambda s: s.say(0, [(0,69),(.3,69),(.32,74),(.62,74),(.64,69),(.94,69),(.96,74),(1.3,74)], [(0,'a'),(1.3,'a')], who='trumpet', small=1.2, wobble=.05))
fx('t_train', 1.7, -18)(lambda s: [s.air(a, .11, 900, 500, .9-.1*(i%2), peak=.2) for i, a in enumerate((0,.17,.34,.51))] and [s.note('organ', m, .72, .16, .7, .7) and s.note('organ', m, .96, .5, .8, .7) for m in (62,66,69)] and s)
fx('t_propeller', 1.5, -19)(lambda s: [s.air(.055*i*(1-.008*i), .06, 420+18*i, 300+14*i, .5+.02*i, peak=.3) for i in range(26)] and s.say(0, [(0,45),(.7,55),(1.4,50)], [(0,'u'),(.7,'o'),(1.4,'u')], who='cellos', small=.9, wobble=.8, rate=24, gain=.5))
fx('t_beep', .9, -19)(lambda s: s.run('glock', (84,88,84,91), 0, .12, .08, .7, .8, ring=.12).say(.02, [(0,76),(.10,76),(.12,None),(.24,83),(.36,83),(.38,None),(.48,79),(.70,86)], [(0,'i'),(.24,'e'),(.5,'i')], small=1.5, wobble=.05, gain=.7))
fx('t_munch', .9, -20)(lambda s: [s.rec(CB+'Cabasa1_Rub_v2_rr1_Mid.wav', a, .9, rate=r, b=.12, a=.02).rec(WB+'wood_click_pp_rr2.wav', a+.02, .3, rate=.6, b=.08) for a, r in ((0,.9),(.22,.8),(.44,1.0))] and s.say(.58, [(0,64),(.26,69)], [(0,'m'),(.26,'m')], gain=.5))
fx('t_boing', 1.0, -18)(lambda s: s.rec(FX_+'flexatone_fast.wav', 0, .6, rate=.7, b=.7, fade=.4).say(0, [(0,52),(.12,72),(.24,58),(.38,68),(.52,60),(.70,64)], [(0,'o'),(.7,'o')], who='clarinet', small=1.1, wobble=.4, rate=14, gain=.7))
voice('t_spooky', 1.7, [(0,64),(.5,74),(1.0,70),(1.6,60)], [(0,'u'),(.6,'o'),(1.5,'u')], -19, who='ocarina', small=.9, wobble=.9, rate=5.5)
fx('t_strum', 1.4, -18)(lambda s: s.run('strum', (55,59,62,67,71), 0, .035, .7, .7, .9, ring=.9).run('strum', (71,74,79), .42, .09, .4, .6, .8, ring=.7))
fx('t_drum', 1.0, -17)(lambda s: [s.rec(CJ+f, a, g, rate=r, b=.3) for f, a, g, r in (('Cajon_hit1_mp_rr1.wav',0,1,.9),('Cajon_hit2_pp_rr1.wav',.16,.6,1.2),('Cajon_hit2_pp_rr1.wav',.26,.7,1.25),('Cajon_hit1_mp_rr1.wav',.38,1,.8),('Cajon_hit3_p_rr1.wav',.56,1,1.1))] and s)
fx('t_trumpet', 1.2, -17)(lambda s: s.note('trumpetx', 67, 0, .1, .7).note('trumpetx', 67, .13, .1, .7).note('trumpetx', 72, .26, .12, .8).note('trumpet', 76, .42, .5, .85))
fx('t_piano', 1.4, -18)(lambda s: s.run('uprightf', (72,76,79,84,79,76,84), 0, .12, .16, .65, 1, ring=.4))
fx('t_sparkle', 1.3, -20)(lambda s: s.run('glocks', (84,88,91,96,100,103), 0, .07, .3, .6, .9, ring=.8).run('harp', (72,76,79,84,88), .05, .06, .3, .5, .6, ring=.8))
fx('t_clink', .9, -20)(lambda s: s.note('glock', 96, 0, .1, .6, ring=.4).note('glock', 91, .16, .1, .55, ring=.4).rec(V('Finger Cymbals/')+'Fing_Cymb.wav', .0, .4, b=.6, fade=.3))
fx('t_ticktock', 1.7, -20)(lambda s: [s.rec(CL+'Claves1_Hit_v1_rr1_Mid.wav', a, 1, rate=r, b=.09) for a, r in ((0,.8),(.26,.6),(.52,.8),(.78,.6))] and s.note('chimes', 72, 1.0, .4, .6, .7, ring=.6))
fx('t_bell', 1.3, -19)(lambda s: [s.note('glock', 91, a, .06, .75, ring=.5) for a in (0,.09,.18,.27,.36)] and s.note('chimes', 79, .46, .4, .6, .8, ring=.7))
fx('t_knock', .8, -18)(lambda s: [s.rec(WB+'wood_click_mp.wav', a, 1, rate=r, b=.14) for a, r in ((0,.8),(.14,.8),(.34,1.1))] and s.rec(V('Slit Drum/LogDrumLo_MedM_v1_rr1_Sum.wav'), .34, .6, b=.2))
fx('t_breeze', 1.5, -21)(lambda s: s.air(0, .8, 500, 1500, .8, peak=.5).air(.45, .9, 1400, 420, .7, peak=.4).run('kalimba', (76,79,83), .3, .14, .2, .4, .5, ring=.5))
def build(name):
    f, T_, level = FX[name]; s = Fx(T_); f(s); y = s.out(level); m = y.mean(1); sp = np.abs(np.fft.rfft(m))**2; fr = np.fft.rfftfreq(len(m), 1/SR); e = sp.sum()+1e-12; bands_ = [10*np.log10(sp[(fr >= a) & (fr < b)].sum()/e+1e-9) for a, b in ((40,250),(250,1000),(1000,4000),(4000,14000))]
    return name, y.astype('float32'), f'{name:11}{len(y)/SR:5.2f}s peak {np.abs(y).max():.2f} loud {20*np.log10(loud(y)):6.1f}  ' + ' '.join(f'{v:6.1f}' for v in bands_)
if __name__ == '__main__':
    from multiprocessing import Pool
    only = sys.argv[3:]; names = only or list(FX); out = []
    with Pool(3) as pool:
        for n, y, line in pool.imap(build, names, chunksize=4): out.append((n, y)); print(line, flush=True)
    if not only:
        # the sheet opens with one click, so the player can measure how much silence its MP3 decoder adds
        gap = int(.08*SR); click = np.zeros((int(.2*SR), 2), 'float32'); click[int(.1*SR):int(.1*SR)+24] = .8; parts, at, table = [click], len(click), {}
        for n, y in out: table[n] = [round(at/SR, 4), round(len(y)/SR, 4)]; parts += [y, np.zeros((gap, 2), 'float32')]; at += len(y)+gap
        x = np.concatenate(parts+[np.zeros((int(.3*SR), 2), 'float32')]); os.makedirs(sys.argv[2], exist_ok=True); size = save(x, sys.argv[2]+'/effects.mp3', 112); json.dump({'click':.1, 'at':table}, open(sys.argv[2]+'/effects.json', 'w'), indent=0); print(f'{len(out)} effects, {len(x)/SR:.0f} s, {size/1e6:.2f} MB')
