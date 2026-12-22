"""Who plays what. One arrangement for the map of each world, a calm one for its levels, and one for every holiday.
  python bands.py SOUNDS_DIR OUT_DIR [names]"""
import sys, json, time
import orchestra; orchestra.SND = sys.argv[1] if len(sys.argv) > 1 else orchestra.SND
from tunes import *
SN = lambda k, r=(1,2): [P(f'Snare2-HitSN_v{k}_rr{i}_Sum.wav') for i in r]; TAP = [P(f'Snare2-taps_v2_rr{i}_Sum.wav') for i in (1,2)]; ROLL = P('Snare2-rollSN_v3_rr1_Sum.wav'); CRASH = P('cymbal-crash1_mf_rr1.wav'); CRASHS = P('cymbal-crash1_mp_rr1.wav'); SWELL = P('susCymb1-cresc-Short_v1.wav'); SWELLM = P('susCymb1-cresc-Median_v1.wav')
MARKUP = V('Mark Trees/Legacy/windchimes_asc1.wav'); MARKDN = V('Mark Trees/Legacy/windchimes_desc1.wav'); STROKE = V('Bell Tree/Stroke/BellTree_Stroke_1_Mid.wav'); WHISTLE = 'vcsl/Aerophones/Edge-blown Aerophones/Train Whistle, Toy/Main_TrainLow_Double-001.wav'; COWH = [V('Cowbells/Cowbell2_Muted_v2_rr1_Mid.wav')]; HATO = [V('Hi-Hat Cymbal/HiHat_HitLoose_rr1_Mid.wav')]
def M(p): return 'vcsl/Membranophones/Struck Membranophones/'+p
FRAME = [f'HDrumL_Hit_v2_rr{k}_Sum.wav' for k in (1,2)]; CONGA = [f'Conga_HitN_v2_rr{k}_Sum.wav' for k in (1,2)]; TIMPR = M('Timpani 1/Roll/Timpani3_Roll_v3_rr1_Sum.wav')
FULL = {}; CALM = {}; DAYS = {}
def world(name, tune_, bpm, target=-18.5, **k):
    def keep(f): FULL[name] = (f, tune_, bpm, target, k); return f
    return keep
def day(name, tune_, bpm, target=-18.5, **k):
    def keep(f): DAYS[name] = (f, tune_, bpm, target, k); return f
    return keep
A, B, C = [(0, 8)], [(8, 16)], [(16, 24)]; AC = A+C
@world('w01', 'toymaker', 112)
def _(b):                                                      # the toy shop wakes up: wooden bars, plucked strings, a little flute
    b.tune('marimba', 0, .85, bars=AC, gain=1.05, pan=-.12); b.tune('glock', 1, .6, bars=C, gain=.32, pan=.3, send=.35); b.tune('flute', 0, .7, bars=B, gain=.95, send=.3); b.tune('clarinet', 0, .55, bars=B, gain=.5, pan=-.3, below=True, send=.3); b.tune('clarinetx', 0, .6, bars=C, gain=.5, pan=.3, below=True)
    b.bass('pizzb', '1 . 5 .', 29, .8, gain=1.0, send=.1); b.comp('pizza', '. . x . . . x .', 55, 72, 3, .55, bars=AC, gain=.55, pan=.35); b.comp('harp', '1 2 3 2 1 2 3 2', 53, 72, 3, .55, bars=B, gain=.6, pan=.3, send=.35); b.pad('violins', 60, 79, 3, .5, bars=B, gain=.34, pan=-.3, send=.4); b.pad('cellos', 43, 60, 2, .5, bars=C, gain=.26, pan=.25, send=.35)
    b.drum(WOOD, 'x . o . x . o o', .5, bars=AC, gain=.42, pan=.4); b.drum(SHAKE, '. o x o . o x o', .5, bars=B+C, gain=.34, pan=-.45); b.drum(TRIM, 'o . . . x . . .', .5, bars=A, gain=.24, pan=-.5); b.one(TRI[0], 63.5, .5, .35, -.4)
@world('w02', 'clockwork', 106)
def _(b):                                                      # clocks everywhere: a steady tick, low reeds and tiny bells
    b.tune('glock', 0, .7, bars=A, gain=.62, pan=.15, send=.35, short=.9); b.tune('vibes', 0, .75, bars=AC, gain=.75, pan=-.1, send=.3); b.tune('oboe', 0, .7, bars=B, gain=.8, send=.3); b.tune('clarinetx', 0, .7, bars=C, gain=.6, pan=.2); b.tune('bassoonx', -1, .55, bars=B, gain=.5, pan=-.3, below=True)
    b.bass('bassoonx', '1 . 5 . 1 . 5 .', 36, .7, gain=.8, pan=-.15); b.bass('pizzb', '1 - . . 5 - . .', 28, .75, gain=.9); b.comp('kalimba', '1 3 2 3 1 3 2 3', 57, 76, 3, .6, gain=.62, pan=.35); b.comp('pizzv', '. x . x . x . x', 60, 76, 2, .45, bars=C, gain=.45, pan=-.35); b.pad('violas', 55, 74, 3, .5, bars=B, gain=.28, pan=.2, send=.4)
    b.drum(TICK, 'x . x . x . x .', .6, gain=.42, pan=-.35); b.drum(WOODL, '. . x . . . x .', .5, gain=.34, pan=.35); b.drum([V('Ratchet/Ratchet1_Crank_rr1_Mid.wav')], '. . . . . . . x', .45, bars=[(7, 8), (15, 16)], gain=.22, pan=.5, long=.5)
@world('w03', 'candy', 156)
def _(b):                                                      # a sugary waltz: xylophone, piccolo, sleigh-light triangle
    b.tune('xylo', 0, .75, bars=[(0, 16)], gain=.8, pan=.12); b.tune('piccolo', 1, .55, bars=[(24, 32)], gain=.30, pan=-.2, send=.35); b.tune('flute', 0, .75, bars=[(16, 32)], gain=.85, send=.3); b.tune('glock', 1, .5, bars=[(8, 16), (24, 32)], gain=.28, pan=.35, send=.4); b.tune('clarinet', 0, .5, bars=[(16, 32)], gain=.42, pan=-.3, below=True)
    b.bass('pizzb', '1 . .', 31, .85, gain=1.0); b.comp('pizza', '. x x', 55, 74, 3, .55, gain=.6, pan=.3); b.comp('harp', '. x x', 60, 79, 3, .5, bars=[(16, 24)], gain=.42, pan=-.3, send=.35); b.pad('violins', 60, 79, 3, .5, bars=[(16, 32)], gain=.28, pan=-.25, send=.4); b.drum(TRIM, 'x . .', .5, gain=.26, pan=-.45); b.drum(TAMB, '. o o', .45, bars=[(8, 16), (24, 32)], gain=.24, pan=.45)
@world('w04', 'ribbon', 122)
def _(b):                                                      # snipping and curling: plucked strings with a cheeky clarinet
    b.tune('pizzv', 0, .85, bars=AC, gain=1.05, pan=-.1, send=.25); b.tune('clarinet', 0, .75, bars=B, gain=.95, send=.28); b.tune('glock', 1, .55, bars=AC, gain=.28, pan=.35, send=.4); b.tune('recorderx', 0, .6, bars=C, gain=.5, pan=.3); b.tune('pizza', 0, .6, bars=AC, gain=.5, pan=.25, below=True)
    b.bass('pizzb', '1 . . 5 . . 1 .', 29, .8, gain=1.0); b.comp('marimba', '. x . x . x . x', 58, 75, 3, .5, bars=B+C, gain=.5, pan=.3); b.comp('pizza', '. . x . . . x .', 55, 72, 3, .5, bars=A, gain=.5, pan=.3); b.pad('violins', 58, 77, 3, .5, bars=B, gain=.3, pan=-.3, send=.4); b.drum(SHAKE, 'o o x o o o x o', .45, gain=.34, pan=-.4); b.drum(CLAP, '. . . . . . x .', .5, bars=C, gain=.32, pan=.2); b.drum(WOOD, '. . . x . . x .', .5, bars=A, gain=.32, pan=.45)
@world('w05', 'parade', 118)
def _(b):                                                      # the toy band marches past
    b.tune('trumpetx', 0, .8, bars=AC, gain=.72, pan=.1, short=.9); b.tune('piccolo', 1, .6, bars=C, gain=.34, pan=-.3, send=.3); b.tune('horn', -1, .7, bars=B, gain=.7, pan=.15, send=.3); b.tune('flute', 0, .7, bars=B, gain=.6, pan=-.15, send=.3); b.tune('clarinetx', 0, .65, bars=AC, gain=.45, pan=-.25, below=True); b.tune('glock', 1, .6, bars=AC, gain=.3, pan=.35, send=.35)
    b.bass('tubax', '1 . 5 .', 34, .85, gain=.95, send=.15); b.comp('trombonex', '. x . x', 48, 65, 3, .5, bars=AC, gain=.42, pan=-.3); b.comp('hornx', '. x . x', 50, 67, 3, .5, bars=B, gain=.36, pan=-.3)
    b.drum(BD, 'x . . . x . . .', .7, gain=.75); b.drum(SN(3), '. . x . . . x o', .55, gain=.42, pan=.1); b.drum(TAP, 'o . . oo. o . oo.'.replace(' ', ''), .4, bars=AC, gain=.26, pan=.1) if 0 else b.drum(TAP, 'o.oo o.oo o.oo o.oo', .4, bars=AC, gain=.24, pan=.1); b.drum(TRIM, 'x . . . x . . .', .5, bars=B, gain=.22, pan=-.4); b.one(CRASHS, 0, .5, .4, .2); b.one(CRASHS, 64, .55, .42, .2)
@world('w06', 'brush', 98, swing=.28)
def _(b):                                                      # a lazy afternoon at the easel
    b.tune('clarinet', 0, .75, bars=AC, gain=.95, pan=-.08, send=.28); b.tune('vibes', 0, .75, bars=B, gain=.95, send=.35); b.tune('vibes', 0, .5, bars=C, gain=.4, pan=.3, below=True, send=.35); b.tune('harmon', 0, .5, bars=C, gain=.26, pan=-.35, send=.35)
    b.bass('pizzb', '1 5 8 5', 28, .85, gain=1.05); b.comp('grand', '. . x . . x . .', 57, 74, 4, .5, gain=.55, pan=.3, send=.22); b.comp('vibes', 'x - - - - - - -', 60, 76, 3, .4, bars=A, gain=.32, pan=.35, send=.4); b.drum(HAT, '. . x o . . x o', .5, gain=.34, pan=-.35); b.drum(TAP, 'x . o . x . o .', .4, gain=.2, pan=.2); b.drum(SHAKE, 'o . x . o . x .', .4, bars=B+C, gain=.2, pan=-.45)
@world('w07', 'daisy', 176)
def _(b):                                                      # the carousel's barrel organ
    b.tune('organ4', 0, .8, gain=.8, pan=-.1, send=.28); b.tune('organ', 0, .6, gain=.4, pan=.15, below=True, send=.28); b.tune('glock', 1, .55, gain=.28, pan=.35, send=.35); b.tune('piccolo', 1, .5, bars=[(16, 32)], gain=.24, pan=-.35, send=.3)
    b.bass('tubax', '1 . .', 33, .75, gain=.75); b.comp('organ', '. x x', 55, 72, 3, .5, gain=.36, pan=.25); b.drum(BD, 'x . .', .6, gain=.6); b.drum(TAMB, '. x x', .45, gain=.28, pan=.4); b.drum(TRIM, 'x . .', .5, gain=.2, pan=-.4); b.drum(SN(1), '. o o', .4, bars=[(16, 32)], gain=.24)
@world('w08', 'switchyard', 132)
def _(b):                                                      # freight cars clack by and somebody has a harmonica
    b.tune('harmonica', 0, .8, bars=A, gain=.85, send=.25); b.tune('harmonica', 0, .7, bars=C, gain=.75, pan=-.15, send=.25); b.tune('fiddle', 0, .7, bars=B, gain=.7, pan=.1, send=.28); b.tune('fiddle', 0, .5, bars=C, gain=.42, pan=.3, below=True, send=.28)
    b.bass('pizzb', '1 . 5 . 1 . 5 .', 31, .85, gain=1.0); b.comp('strum', 'x . x x . x x .', 55, 74, 3, .55, gain=.6, pan=.3, roll=22); b.comp('upright', '. . x . . . x .', 55, 72, 3, .5, bars=B+C, gain=.4, pan=-.3)
    b.drum(TAP, 'xooo xooo xooo xooo'.replace('xooo', 'oxoX'), .42, gain=.36, pan=.05); b.drum(SHAKE, 'o x o x o x o x', .45, gain=.28, pan=-.4); b.drum(BD, 'x . . . x . . .', .5, gain=.5); b.one(WHISTLE, 61.5, .55, .34, .45, long=2.2)
@world('w09', 'hornpipe', 112)
def _(b):                                                      # sailors on deck
    b.tune('fiddle', 0, .8, bars=AC, gain=.8, pan=-.1, send=.25); b.tune('piccolo', 0, .65, bars=C, gain=.42, pan=.3, send=.3); b.tune('sopranox', 0, .75, bars=B, gain=.75, send=.28); b.tune('clarinetx', 0, .6, bars=B, gain=.5, pan=-.3, below=True)
    b.bass('pizzb', '1 . 5 .', 30, .8, gain=.95); b.bass('bassoonx', '1 . . . 5 . . .', 38, .6, bars=B+C, gain=.5, pan=-.2); b.comp('strum', 'x . x x . x x x', 57, 74, 3, .55, gain=.55, pan=.35, roll=20); b.comp('harmonica', '. . x . . . x .', 62, 78, 3, .45, bars=C, gain=.26, pan=-.35)
    b.drum([M('Frame Drum/'+f) for f in FRAME], 'x . o o x . o .', .6, gain=.55); b.drum(TAMB, '. . x . . . x o', .45, gain=.28, pan=.4); b.drum(WOOD, 'o o x o o o x o', .4, bars=B, gain=.22, pan=-.4)
@world('w10', 'cancan', 142)
def _(b):                                                      # curtain up
    b.tune('violinx', 0, .8, bars=AC, gain=.85, pan=-.15, send=.25); b.tune('piccolo', 1, .6, bars=C, gain=.3, pan=.3, send=.3); b.tune('trumpetx', 0, .65, bars=C, gain=.45, pan=.15, short=.85); b.tune('flute', 0, .7, bars=A, gain=.5, pan=.2, send=.3); b.tune('clarinet', 0, .75, bars=B, gain=.85, send=.28); b.tune('oboe', 0, .5, bars=B, gain=.4, pan=.3, below=True, send=.3); b.tune('violax', 0, .55, bars=AC, gain=.4, pan=.25, below=True)
    b.bass('pizzb', '1 5 1 5', 31, .8, gain=.95); b.bass('tubax', '1 . 5 .', 34, .6, bars=C, gain=.5); b.comp('pizza', '. x . x . x . x', 55, 74, 3, .5, gain=.5, pan=.3); b.comp('hornx', '. x . x . x . x', 52, 69, 3, .4, bars=C, gain=.26, pan=-.3)
    b.drum(BD, 'x . . . x . . .', .55, bars=B+C, gain=.55); b.drum(SN(1), '. o . o . o . x', .45, bars=C, gain=.32); b.drum(TAMB, '. x . x . x . x', .42, gain=.24, pan=.4); b.one(CRASHS, 64, .55, .4, .2); b.one(SWELL, 60.5, .5, .3, .2, long=2.4)
@world('w11', 'elise', 128, times=1)
def _(b):                                                      # a music box in the clock tower
    b.tune('glock', 0, .7, bars=[(0, 14)], gain=.72, pan=.05, send=.4); b.tune('chimes', 0, .6, bars=[(0, 14)], gain=.42, pan=-.2, send=.4); b.tune('kalimba', 0, .8, bars=[(14, 36)], gain=.85, pan=-.05, send=.3); b.tune('glock', 1, .5, bars=[(14, 36)], gain=.2, pan=.35, send=.45); b.tune('flute', 0, .5, bars=[(22, 28)], gain=.4, pan=.25, send=.4)
    b.comp('harp', '1 2 3 . . .', 45, 64, 3, .6, gain=.62, pan=.2, send=.35); b.bass('pizzc', '1 . .', 40, .6, bars=[(14, 36)], gain=.6, pan=-.2); b.pad('violas', 55, 72, 3, .45, bars=[(22, 36)], gain=.22, pan=.2, send=.45); b.drum(TICK, 'x . o', .5, gain=.24, pan=-.4)
@world('w12', 'lantern', 56)
def _(b):                                                      # lights between dark trees
    b.tune('ocarina', 0, .75, bars=[(0, 8)], gain=.85, pan=-.1, send=.45); b.tune('flute', 0, .75, bars=[(8, 16)], gain=.85, pan=.05, send=.45); b.tune('chimes', 0, .7, bars=[(16, 24)], gain=.8, send=.5); b.tune('ocarina', 0, .5, bars=[(16, 24)], gain=.42, pan=.25, below=True, send=.45)
    b.comp('harp', '1 2 3 2 3 2', 48, 67, 3, .55, gain=.72, pan=.25, send=.4); b.bass('pizzc', '1 . 5 .', 36, .6, gain=.6, pan=-.25, send=.3); b.pad('violas', 52, 71, 3, .5, bars=[(8, 24)], gain=.3, pan=-.2, send=.5); b.pad('cellos', 40, 59, 2, .5, gain=.24, pan=.2, send=.5); b.comp('vibes', '. . . . . x', 64, 83, 2, .4, gain=.2, pan=-.4, send=.6); b.one(MARKDN, 14.5, .4, .22, .4, long=4); b.one(MARKDN, 46, .4, .2, -.4, long=4)
@world('w13', 'rainbow', 104)
def _(b):                                                      # flowers after rain
    b.tune('kalimba', 0, .85, bars=A, gain=1.0, pan=-.1, send=.28); b.tune('recorder', 0, .7, bars=B, gain=.75, send=.32); b.tune('recorder', 0, .6, bars=C, gain=.55, pan=.15, send=.32); b.tune('kalimba', 0, .7, bars=C, gain=.75, pan=-.15); b.tune('glock', 1, .5, bars=B, gain=.2, pan=.4, send=.45); b.tune('clarinet', 0, .45, bars=B, gain=.38, pan=-.3, below=True, send=.3)
    b.bass('pizzb', '1 . . 5 1 . 5 .', 31, .75, gain=.95); b.comp('harp', '1 2 3 4 3 2 3 2', 55, 76, 4, .5, gain=.55, pan=.3, send=.35); b.comp('marimba', '. x . . x . x .', 55, 72, 2, .5, bars=B+C, gain=.42, pan=-.35); b.pad('violins', 62, 81, 3, .45, bars=B+C, gain=.24, pan=.2, send=.45); b.drum(SHAKE, 'o x o x o x o x', .4, gain=.28, pan=-.4); b.drum(TRI, 'o . . . . . . .', .4, bars=[(8, 9), (16, 17)], gain=.24, pan=.4)
@world('w14', 'jig', 118)
def _(b):                                                      # ropes, sails and a jig
    b.tune('fiddle', 0, .8, bars=[(0, 16)], gain=.8, pan=-.12, send=.25); b.tune('sopranox', 0, .7, bars=[(8, 24)], gain=.6, pan=.2, send=.28); b.tune('fiddle', 0, .7, bars=[(24, 32)], gain=.72, pan=-.12, send=.25); b.tune('piccolo', 0, .5, bars=[(24, 32)], gain=.3, pan=.35, send=.3)
    b.bass('pizzb', '1 . 5 .', 31, .8, gain=.95); b.comp('strum', 'x . x x . x', 57, 74, 3, .55, gain=.55, pan=.35, roll=16); b.comp('harp', '1 2 3 2 3 2', 55, 74, 3, .45, bars=[(16, 32)], gain=.36, pan=-.35); b.drum([M('Frame Drum/'+f) for f in FRAME], 'x . o x o o', .55, gain=.55); b.drum(TAMB, '. . x . . x', .42, gain=.24, pan=.4); b.drum(CLAP, '. . . x . .', .45, bars=[(24, 32)], gain=.26, pan=.15)
@world('w15', 'vault', 118)
def _(b):                                                      # tiptoe past the locks
    b.tune('bassoonx', -1, .8, bars=A, gain=.95, pan=-.1); b.tune('xylos', 0, .6, bars=A, gain=.42, pan=.25); b.tune('trumpetmute', 0, .7, bars=B, gain=.55, pan=.1, send=.28); b.tune('clarinetx', 0, .8, bars=C, gain=.85, pan=-.1); b.tune('pizzv', 0, .7, bars=C, gain=.6, pan=.25)
    b.bass('pizzb', '1 . 1 . 5 . 1 .', 28, .85, gain=1.1); b.comp('pizza', '. . . x . . x .', 55, 72, 3, .5, gain=.5, pan=.35); b.comp('vibes', 'x - - - . . . .', 58, 76, 3, .4, bars=B, gain=.3, pan=-.35, send=.45); b.drum(['vsco/Percussion/Snare2-taps_v1_rr1_Sum.wav'], '. . x . . . x .', .5, gain=.28); b.drum(TRIM, '. . . . x . . .', .45, gain=.22, pan=-.4); b.drum(WOODL, '. o . . . o . x', .45, bars=B+C, gain=.3, pan=.4); b.one(V('Vibraslap/Legacy/vibraslap_rr1.wav'), 62, .5, .26, .3)
@world('w16', 'dolls', 126)
def _(b):                                                      # a doll inside a doll inside a doll
    b.tune('psaltery', 0, .8, bars=A, gain=.9, pan=-.1, send=.28); b.tune('fiddle', 0, .75, bars=B, gain=.75, pan=.1, send=.28); b.tune('clarinet', 0, .75, bars=C, gain=.75, pan=-.1, send=.25); b.tune('psaltery', 0, .6, bars=C, gain=.5, pan=.3); b.tune('fiddle', 0, .5, bars=C, gain=.4, pan=.3, below=True)
    b.bass('pizzb', '1 . 5 .', 28, .85, gain=1.05); b.comp('strum', '. x . x . x . x', 55, 74, 3, .6, gain=.62, pan=.3, roll=14); b.comp('marimba', '1 3 2 3 1 3 2 3', 57, 74, 3, .45, bars=B, gain=.36, pan=-.35); b.pad('cellos', 45, 62, 2, .5, bars=B+C, gain=.24, pan=-.2, send=.35); b.drum(TAMB, '. x . x . x . x', .42, gain=.28, pan=.4); b.drum([M('Frame Drum/'+f) for f in FRAME], 'x . . . x . o .', .5, gain=.5)
@world('w17', 'dinosaur', 94)
def _(b):                                                      # heavy feet, friendly faces
    b.tune('tubax', -1, .85, bars=AC, gain=.95, short=.9); b.tune('bassoonx', 0, .75, bars=AC, gain=.7, pan=-.2); b.tune('balafon', 1, .7, bars=C, gain=.55, pan=.25); b.tune('clarinet', 0, .7, bars=B, gain=.85, send=.25); b.tune('bassoon', -1, .55, bars=B, gain=.5, pan=-.25, below=True)
    b.bass('pizzb', '1 . . . 5 . . .', 31, .8, bars=B, gain=1.0); b.comp('marimba', '. x . x . x x .', 55, 72, 3, .55, gain=.55, pan=.3); b.comp('balafon', '1 . 2 3 . 2 1 .', 62, 79, 3, .5, bars=B, gain=.36, pan=-.35); b.drum(BD, 'x . . . x . . .', .8, gain=.85); b.drum(LOG, '. . x . . x . .', .55, gain=.5, pan=-.3); b.drum(LOGH, '. . . x . . x x', .5, gain=.4, pan=.3); b.drum(SHAKE, 'o x o x o x o x', .42, bars=B+C, gain=.26, pan=.45)
@world('w18', 'island', 112)
def _(b):                                                      # palm trees, buried gold
    b.tune('balafon', 0, .85, bars=A, gain=1.0, pan=-.1); b.tune('marimba', 0, .85, bars=B, gain=1.0, pan=.08); b.tune('balafon', 0, .75, bars=C, gain=.8, pan=-.15); b.tune('flute', 1, .5, bars=C, gain=.36, pan=.3, send=.3); b.tune('marimba', 0, .55, bars=C, gain=.42, pan=.3, below=True)
    b.bass('pizzb', '1 . . 5 . . 1 .', 29, .85, gain=1.1); b.comp('strum', '. x . x . x x .', 57, 76, 3, .55, gain=.55, pan=.35, roll=14); b.comp('kalimba', '1 . 3 2 . 3 2 .', 60, 79, 3, .5, gain=.42, pan=-.35); b.drum([M('Conga/'+f) for f in CONGA], '. . x . . . x x', .55, gain=.5, pan=-.25); b.drum(SHAKE, 'o x o x o x o x', .45, gain=.34, pan=.4); b.drum(CLAVE, 'x . . x . . x .', .45, bars=B+C, gain=.24, pan=-.45); b.drum(BD, 'x . . . x . . .', .45, gain=.45)
@world('w19', 'cloud', 100)
def _(b):                                                      # high above everything
    b.tune('flute', 0, .75, bars=[(0, 16)], gain=.85, send=.5); b.tune('violins', 0, .65, bars=[(16, 32)], gain=.7, pan=-.1, send=.5); b.tune('chimes', 0, .55, bars=[(24, 32)], gain=.45, pan=.2, send=.55); b.tune('horn', -1, .5, bars=[(16, 24)], gain=.4, pan=.25, below=True, send=.5)
    b.comp('harp', '1 2 3 4 3 2', 46, 70, 4, .6, gain=.8, pan=.2, send=.45); b.bass('basses', '1 - -', 34, .5, gain=.42, send=.35); b.pad('violas', 55, 74, 3, .5, gain=.3, pan=.25, send=.55); b.pad('cellos', 43, 62, 2, .5, bars=[(8, 32)], gain=.26, pan=-.2, send=.5); b.comp('glock', '. . x', 79, 91, 1, .4, gain=.18, pan=.4, send=.6); b.one(MARKUP, 45, .4, .2, -.3, long=4); b.one(STROKE, 0, .4, .16, .35, long=4)
@world('w20', 'toymaker', 118, target=-17.5)
def _(b):                                                      # the first tune comes home with the whole orchestra
    b.tune('violinsf', 0, .85, bars=AC, gain=.85, pan=-.2, send=.4); b.tune('trumpet', 0, .75, bars=C, gain=.62, pan=.15, send=.35); b.tune('flute', 1, .65, bars=AC, gain=.45, pan=.2, send=.35); b.tune('horn', 0, .75, bars=B, gain=.85, pan=.1, send=.4); b.tune('violins', 0, .7, bars=B, gain=.6, pan=-.25, send=.4); b.tune('glock', 1, .6, bars=AC, gain=.28, pan=.35, send=.4); b.tune('violas', 0, .6, bars=AC, gain=.42, pan=.25, below=True, send=.4); b.tune('oboe', 0, .5, bars=B, gain=.36, pan=.3, below=True, send=.35)
    b.bass('basses', '1 - 5 -', 29, .75, gain=.62, send=.25); b.bass('tuba', '1 - - -', 29, .6, bars=C, gain=.5, send=.25); b.bass('pizzc', '1 . 5 .', 41, .7, gain=.5, pan=.15); b.comp('pizza', '. x . x . x . x', 55, 74, 3, .5, bars=A, gain=.45, pan=.3); b.comp('harpf', '1 2 3 4 3 2 3 2', 53, 77, 4, .6, bars=B+C, gain=.5, pan=.35, send=.35); b.pad('horn', 50, 67, 3, .5, bars=C, gain=.3, pan=-.15, send=.4); b.pad('cellos', 45, 64, 3, .55, bars=B+C, gain=.32, pan=.2, send=.4)
    b.drum(BD, 'x . . . x . . .', .6, bars=AC, gain=.6); b.drum(SN(3), '. . o . . . x o', .5, bars=C, gain=.34); b.drum(TAMB, '. x . x . x . x', .42, bars=C, gain=.22, pan=.4); b.one(CRASH, 64, .7, .5, .1); b.one(CRASHS, 0, .5, .36, .2); b.one(SWELLM, 60, .55, .34, .2, long=4); b.one(TIMPR, 60, .55, .5, 0, long=2.1)
# ----- calm versions, played while she thinks: slower, thinner, the tune comes and goes -----
def calm(name, tune_, bpm, lead, answer, chords, warm='violas', beat=SHAKE, target=-21):
    def f(b):
        n = int(b.t.len/b.t.bar); a, z = {24:(8,16), 32:(8,24), 36:(14,28)}.get(n, (n//3, 2*n//3)); three, six = b.t.bar == 3, b.t.bar == 2; o1, o2 = [(0, a), (z, n)], [(a, z)]
        b.tune(lead[0], lead[1], .68, bars=o1, gain=lead[2], pan=-.1, send=.32); b.tune(answer[0], answer[1], .52, bars=o2, gain=answer[2], pan=.18, send=.42)
        b.bass('pizzb', '1 . .' if three else '1 . 5 .' if six else '1 . . . 5 . . .', 29, .62, gain=.8); b.comp(chords[0], '1 2 3 2 3 2' if three or six else '1 . 2 3 . 2 3 .', chords[1], chords[1]+19, 3, .45, gain=chords[2], pan=.3, send=.32); b.pad(warm, 53, 72, 3, .45, bars=[(a, n)], gain=.2, pan=-.25, send=.5)
        beat and b.drum(beat, 'o . .' if three else 'o . o x . o' if six else 'o . x . o . x .', .36, bars=[(a//2, n)], gain=.2, pan=-.35)
    CALM[name] = (f, tune_, bpm, target, {})
calm('c01','toymaker',94,('marimba',0,1.0),('vibes',0,.75),('harp',53,.5)); calm('c02','clockwork',90,('vibes',0,1.0),('clarinet',0,.62),('kalimba',57,.5),beat=TICK); calm('c03','candy',128,('kalimba',0,1.0),('flute',0,.6),('pizza',55,.5)); calm('c04','ribbon',100,('pizzv',0,1.05),('clarinet',0,.62),('marimba',55,.45))
calm('c05','parade',96,('grand',0,1.0),('horn',-1,.6),('pizza',55,.5),beat=TAP); calm('c06','brush',84,('vibes',0,1.0),('clarinet',0,.6),('grand',55,.45),beat=HAT); calm('c07','daisy',138,('glocks',1,.62),('kalimba',0,.85),('harp',53,.55)); calm('c08','switchyard',104,('upright',0,1.0),('harmonica',0,.42),('strum',57,.45))
calm('c09','hornpipe',88,('kalimba',0,1.0),('ocarina',0,.6),('harp',55,.5)); calm('c10','cancan',104,('pizzv',0,1.0),('flute',0,.55),('marimba',55,.45)); calm('c11','elise',104,('grand',0,1.0),('glocks',1,.5),('harp',45,.55),beat=TICK); calm('c12','lantern',48,('chimes',0,.95),('flute',0,.6),('harp',50,.55),beat=None)
calm('c13','rainbow',88,('marimba',0,1.0),('recorder',0,.5),('kalimba',57,.5)); calm('c14','jig',92,('psaltery',0,.85),('ocarina',0,.55),('harp',55,.5)); calm('c15','vault',98,('clarinetx',0,.95),('vibes',0,.75),('pizza',55,.5),beat=TICK); calm('c16','dolls',98,('harp',0,1.0),('clarinet',0,.55),('strum',55,.45))
calm('c17','dinosaur',82,('balafon',1,.95),('bassoon',0,.6),('marimba',55,.5)); calm('c18','island',94,('marimba',0,1.0),('flute',1,.45),('kalimba',60,.5)); calm('c19','cloud',88,('harpf',0,1.0),('violins',0,.5),('vibes',56,.42),beat=None); calm('c20','sweetheart',96,('grand',0,1.0),('violins',0,.5),('harp',50,.5),beat=None)
# ----- the calendar -----
@day('christmas', 'jingle', 196)
def _(b):
    b.tune('glock', 1, .7, gain=.55, pan=.12, send=.4); b.tune('chimes', 0, .75, bars=AC, gain=.85, pan=-.1, send=.35); b.tune('violins', 0, .7, bars=B+C, gain=.62, pan=-.2, send=.4); b.tune('trumpet', 0, .6, bars=B, gain=.42, pan=.15, send=.35); b.tune('clarinet', 0, .55, bars=AC, gain=.45, pan=.3, below=True, send=.3)
    b.bass('pizzb', '1 . 5 .', 31, .8, gain=.95); b.comp('pizza', '. x . x', 55, 72, 3, .5, gain=.5, pan=.3); b.comp('harp', '1 2 3 2', 55, 74, 3, .5, bars=C, gain=.42, pan=-.3, send=.35); b.pad('cellos', 43, 62, 2, .5, bars=B+C, gain=.24, pan=.2, send=.4); b.drum(SLEIGH, 'x o x o', .55, gain=.42, pan=-.3); b.drum(TRIM, 'o . . .', .45, gain=.18, pan=.4); b.one(CRASHS, 32, .5, .3, .2)
@day('carols', 'deck', 150)
def _(b):
    b.tune('chimes', 0, .75, gain=.85, pan=-.1, send=.4); b.tune('glock', 1, .55, bars=[(8, 16)], gain=.3, pan=.3, send=.4); b.tune('flute', 0, .7, bars=[(8, 16)], gain=.62, send=.35); b.tune('oboe', 0, .5, bars=[(4, 16)], gain=.4, pan=.3, below=True, send=.35); b.bass('pizzb', '1 . 5 .', 29, .78, gain=.95); b.comp('harp', '1 2 3 2 1 2 3 2', 53, 72, 3, .5, gain=.55, pan=.3, send=.35); b.pad('violins', 57, 76, 3, .5, bars=[(8, 16)], gain=.28, pan=-.25, send=.45); b.drum(SLEIGH, 'x . o . x . o .', .5, gain=.34, pan=-.3)
@day('newyear', 'auld', 96)
def _(b):
    b.tune('horn', 0, .7, bars=[(0, 8)], gain=.8, send=.4); b.tune('violins', 1, .7, bars=[(8, 16)], gain=.72, pan=-.15, send=.45); b.tune('trumpet', 0, .6, bars=[(8, 16)], gain=.5, pan=.15, send=.4); b.tune('glock', 1, .55, gain=.3, pan=.3, send=.45); b.tune('clarinet', 0, .5, gain=.42, pan=-.3, below=True, send=.35)
    b.bass('basses', '1 - 5 -', 29, .65, gain=.55, send=.3); b.bass('pizzc', '1 . 5 .', 41, .6, gain=.45); b.comp('harp', '1 2 3 2 1 2 3 2', 53, 72, 3, .55, gain=.62, pan=.3, send=.4); b.pad('violas', 55, 72, 3, .5, gain=.3, pan=.2, send=.45); b.drum(TRIM, 'x . . . x . . .', .5, gain=.24, pan=-.4); b.one(CRASHS, 32, .55, .36, .2); b.one(SWELL, 28.5, .5, .28, .2, long=2.4)
@day('birthday', 'birthday', 140)
def _(b):
    b.tune('clarinet', 0, .75, bars=[(0, 8)], gain=.9, pan=-.1, send=.25); b.tune('xylo', 0, .75, bars=[(8, 16)], gain=.75, pan=.12); b.tune('trumpet', 0, .7, bars=[(16, 24)], gain=.62, send=.3); b.tune('piccolo', 1, .5, bars=[(16, 24)], gain=.26, pan=.3, send=.3); b.tune('glock', 1, .55, bars=[(0, 8), (16, 24)], gain=.3, pan=.3, send=.35); b.tune('trombone', -1, .55, bars=[(16, 24)], gain=.42, pan=-.25, below=True)
    b.bass('tubax', '1 . .', 33, .8, gain=.85); b.comp('pizza', '. x x', 55, 74, 3, .55, gain=.6, pan=.3); b.comp('hornx', '. x x', 52, 69, 3, .4, bars=[(16, 24)], gain=.28, pan=-.3); b.drum(BD, 'x . .', .55, gain=.55); b.drum(SN(1), '. o o', .42, gain=.26); b.drum(TAMB, '. x x', .42, bars=[(8, 24)], gain=.24, pan=.4); b.drum(CLAP, '. x .', .45, bars=[(16, 24)], gain=.26, pan=-.2)
@day('fireworks', 'yankee', 208)
def _(b):
    b.tune('piccolo', 1, .7, gain=.62, pan=.1, send=.28); b.tune('flute', 1, .65, gain=.5, pan=-.2, send=.28); b.tune('trumpetx', 0, .75, bars=[(8, 16)], gain=.6, pan=.15, short=.9); b.tune('clarinetx', 1, .6, gain=.42, pan=-.3, below=True); b.bass('tubax', '1 . 5 .', 31, .8, gain=.85); b.comp('trombonex', '. x . x', 48, 65, 3, .5, bars=[(8, 16)], gain=.36, pan=-.3); b.comp('pizza', '. x . x', 55, 72, 3, .5, bars=[(0, 8)], gain=.45, pan=.3); b.drum(BD, 'x . x .', .6, gain=.62); b.drum(TAP, 'x.oo x.oo', .45, gain=.36, pan=.1); b.drum(SN(3), '. o . x', .5, bars=[(8, 16)], gain=.36); b.one(CRASHS, 32, .55, .4, .2)
@day('harvest', 'gifts', 108)
def _(b):
    b.tune('fiddle', 1, .7, bars=[(0, 8)], gain=.68, pan=-.1, send=.3); b.tune('flute', 1, .7, bars=[(8, 16)], gain=.8, send=.32); b.tune('harp', 1, .6, bars=[(8, 16)], gain=.45, pan=.3, send=.35); b.tune('clarinet', 0, .55, bars=[(8, 16)], gain=.45, pan=-.3, below=True, send=.3); b.bass('pizzb', '1 . 5 .', 29, .75, gain=.95); b.comp('strum', 'x . x x . x x .', 57, 74, 3, .5, gain=.5, pan=.35, roll=20); b.pad('cellos', 43, 62, 2, .5, bars=[(8, 16)], gain=.28, pan=.2, send=.4); b.drum(SHAKE, 'o . x o o . x o', .42, gain=.26, pan=-.4)
@day('spooky', 'spooky', 138)
def _(b):
    b.tune('bassoonx', -1, .85, bars=A, gain=1.0, pan=-.1); b.tune('pizzc', -2, .7, bars=A, gain=.6, pan=.2); b.tune('clarinetx', 0, .75, bars=B, gain=.8, pan=.1); b.tune('xylos', 0, .6, bars=B, gain=.42, pan=-.25); b.tune('violinx', 0, .8, bars=C, gain=.8, pan=-.15); b.tune('bassoonx', -1, .7, bars=C, gain=.6, pan=.2); b.tune('xylo', 0, .6, bars=C, gain=.42, pan=.3)
    b.bass('pizzb', '1 . 5 .', 28, .85, gain=1.1); b.comp('pizza', '. x . x', 55, 72, 3, .5, bars=B+C, gain=.5, pan=.3); b.pad('tremv', 57, 76, 2, .4, bars=C, gain=.2, pan=-.3, send=.4); b.drum(WOODL, '. o . o', .45, gain=.32, pan=-.35); b.drum(BD, 'x . x .', .5, bars=C, gain=.5); b.drum(TRIM, 'x . . .', .45, bars=B, gain=.2, pan=.4); b.one(V('Vibraslap/Legacy/vibraslap_rr1.wav'), 31, .5, .26, .3); b.one(V('Vibraslap/Legacy/vibraslap_rr2.wav'), 63, .5, .26, -.3)
@day('spring', 'minuet', 132)
def _(b):
    b.tune('recorder', 0, .7, bars=[(0, 16)], gain=.8, pan=-.1, send=.35); b.tune('oboe', 0, .7, bars=[(16, 32)], gain=.75, pan=.1, send=.35); b.tune('glock', 1, .5, bars=[(8, 16), (24, 32)], gain=.2, pan=.35, send=.45); b.tune('kalimba', 0, .55, bars=[(16, 32)], gain=.4, pan=-.3); b.bass('pizzc', '1 . .', 38, .75, gain=.85); b.comp('harp', '1 2 3 2 3 2', 50, 69, 3, .5, gain=.6, pan=.3, send=.35); b.pad('violas', 55, 74, 3, .5, bars=[(16, 32)], gain=.26, pan=-.2, send=.45); b.drum(TRIM, 'o . .', .4, gain=.18, pan=-.4)
@day('valentine', 'sweetheart', 104)
def _(b):
    b.tune('clarinet', 0, .7, bars=[(0, 16)], gain=.85, pan=-.05, send=.38); b.tune('violins', 0, .7, bars=[(16, 32)], gain=.78, pan=-.15, send=.45); b.tune('glock', 1, .5, bars=[(16, 32)], gain=.2, pan=.35, send=.5); b.tune('cellos', -1, .5, bars=[(16, 32)], gain=.42, pan=.25, below=True, send=.4); b.bass('pizzb', '1 . .', 28, .7, gain=.95); b.comp('harp', '1 2 3 4 3 2', 48, 70, 4, .55, gain=.72, pan=.25, send=.4); b.pad('violas', 54, 73, 3, .5, bars=[(8, 32)], gain=.28, pan=.2, send=.5)
def build(job):
    name, out, kbps = job; f, tune_, bpm, target, k = {**FULL, **CALM, **DAYS}[name]; t0 = time.time(); b = Band(T[tune_], bpm, **k); f(b); x = b.finish(target); size = save(x, f'{out}/{name}.mp3', kbps, loop=True); low = lambda a, z: 10*np.log10((np.abs(np.fft.rfft(x.mean(1)))**2)[(lambda q: (q >= a) & (q < z))(np.fft.rfftfreq(len(x), 1/SR))].sum()+1e-9)
    tot = low(20, 16000); return name, {'loop':round(b.L, 5), 'key':T[tune_].key, 'bpm':bpm}, f"{name:10} {b.L:5.1f}s {size/1e3:5.0f} kB  tune {b.balance():+5.1f} dB  loud {lufs(x):.1f}  peak {np.abs(x).max():.2f}  bands " + ' '.join(f'{low(a, z)-tot:5.1f}' for a, z in ((20,120),(120,500),(500,2000),(2000,6000),(6000,16000)))+f'  {time.time()-t0:.0f}s'
if __name__ == '__main__':
    from multiprocessing import Pool
    if sys.argv[3:] == ['table']:                                      # only the list of tunes with their lengths, no sound
        json.dump({n:(lambda b, t, m: {'loop':round(b.L, 5), 'key':t.key, 'bpm':m})(Band(T[v[1]], v[2], **v[4]), T[v[1]], v[2]) for n, v in {**FULL, **CALM, **DAYS}.items()}, open(f'{sys.argv[2]}/tunes.json', 'w'), indent=0, sort_keys=True); sys.exit()
    out = sys.argv[2]; os.makedirs(out, exist_ok=True); names = [n for a in sys.argv[3:] for n in ({'maps':FULL, 'calm':CALM, 'days':DAYS}.get(a) or [a])] or [*FULL, *CALM, *DAYS]; info = json.load(open(f'{out}/tunes.json')) if os.path.exists(f'{out}/tunes.json') else {}
    with Pool(2, maxtasksperchild=2) as pool:
        for n, meta, line in pool.imap(build, [(n, out, 80 if n[0] == 'c' and n[1:].isdigit() else 96) for n in names]): info[n] = meta; print(line, flush=True)
    json.dump(info, open(f'{out}/tunes.json', 'w'), indent=0, sort_keys=True)
