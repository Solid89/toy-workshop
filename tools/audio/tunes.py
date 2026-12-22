"""The game's tunes. Everything named TUNES is original to this game unless it says where it comes from; those are all long out of copyright."""
from score import *
T = {}
def tune(name, abc, **k): T[name] = Tune(abc, **k); return T[name]
# ----- the worlds -----
tune('toymaker', '''"F"c2=Bc d2c2|"F/A"A3F C2z2|"Gm7"B2AB c2B2|"C7"G6z2|"F"c2=Bc d2c2|"D7"A3^F D2z2|"Gm"GABd "C7"cBAG|"F"F4 z4|
 "Bb"d4 f2d2|"F/A"c4 A4|"Gm7"B2d2 "C7"c2B2|"F"A6z2|"Dm"A2d2 f2e2|"G7"d4 =B4|"C7"c2d2 e2g2|"C7"B2A2 G2C2|
 "F"c2=Bc d2c2|"F7"f3c A2z2|"Bb"B2AB d2f2|"Bbm6"g4 f2_d2|"F/C"c2A2 "D7"d2c2|"Gm7"B2G2 "C7"A2G2|"F"F2z2 c2z2|"F"f4 z4|''', key='F')
tune('clockwork', '''"Am"e3d c2A2|"E7/G#"B3c B2^G2|"Am/G"A2c2 e2a2|"D7/F#"^f3e d2z2|"F"a3g f2c2|"C/E"g3f e2c2|"Dm6"d2f2 "E7"e2^G2|"Am"A6z2|
 "C"e2g2 e2c2|"G/B"d2g2 d2B2|"Am"c2e2 c2A2|"E"B6z2|"F"c2a2 g2f2|"C/E"e2g2 c4|"Dm7"f2e2 "E7"d2^G2|"Am"A6z2|
 "Am"e3d c2A2|"E7/G#"B3c B2^G2|"Am/G"A2c2 e2a2|"D7/F#"^f3e d2z2|"F"a3g f2c2|"Bb"d2f2 _b2a2|"E7"^g2e2 B2^G2|"Am"A4 z4|''', key='Am')
tune('candy', '''"G"d2B2d2|"G"g4f2|"C"e2c2e2|"C"g4e2|"Am7"c2A2c2|"D7"f4e2|"G"d2c2B2|"D7"A4z2|"G"d2B2d2|"G7"=f4e2|"C"e2c2e2|"Cm"_e4c2|"G/D"d2g2b2|"D7"a2f2d2|"G"g6|"G"g2z4|
 "Em"b4a2|"Em"g4e2|"Bm"f4d2|"Bm"B6|"C"c2d2e2|"G/B"d4g2|"A7"^c2e2a2|"D7"a2f2d2|"G"d2B2d2|"G7"=f4e2|"C"e2c2e2|"Cm"_e4c2|"G/D"d2g2b2|"D7"a2f2d2|"G"g6|"G"g2z4|''', key='G', meter='3/4')
tune('ribbon', '''"Bb"z2d2 f2d2|"Gm"g3f d4|"Cm7"z2c2 e2c2|"F7"f3e c4|"Bb"z2d2 f2b2|"G7"a2g2 f2d2|"Cm7"e2d2 "F7"c2A2|"Bb"B4 z4|
 "Eb"g4 e2g2|"Bb/D"f4 d4|"Cm7"e4 c2e2|"Bb"d4 B4|"Gm"B2d2 g2f2|"C7"=e4 g4|"F7"f2e2 c2A2|"F7"F4 z4|
 "Bb"z2d2 f2d2|"Gm"g3f d4|"Cm7"z2c2 e2c2|"F7"f3e c4|"Bb"z2d2 f2b2|"Eb"g2e2 "Ebm"_g2e2|"Bb/F"f2d2 "F7"c2A2|"Bb"B4 z4|''', key='Bb')
tune('parade', '''"Bb"B>cd>e f2d2|"Eb"g2e2 "Bb"f4|"Bb"d>ef>d "F7"e2c2|"F7"c2A2 F4|"Bb"B>cd>e f2d2|"Eb"g2b2 "C7"g2=e2|"Bb/F"f2d2 "F7"c2A2|"Bb"B4 z4|
 "Eb"B4 g4|"Eb"f3e B4|"Ab"c4 _a4|"Eb/G"g3f e4|"Fm7"f2e2 "Bb7"d2f2|"Eb"e2d2 "Cm"c2e2|"F7"a2g2 f2c2|"F7"f4 z4|
 "Bb"B>cd>e f2d2|"Eb"g2e2 "Bb"f4|"Bb"d>ef>d "F7"e2c2|"F7"c2A2 F4|"Bb"B>cd>e f2d2|"Eb"g2b2 "C7"g2=e2|"Bb/F"f2d2 "F7"c2A2|"Bb"B4 b4|''', key='Bb')
tune('brush', '''"Dmaj7"f3d A2d2|"Bm7"f3e d4|"Em7"g3e B2e2|"A7"g3f e4|"Dmaj7"f2a2 "D7"=c'2a2|"G"b3a "Gm6"g2e2|"D/A"f2d2 "B7"^d2f2|"Em7"e2g2 "A7"f2e2|
 "G"b4 a2g2|"F#m7"a4 f4|"Em7"g4 f2e2|"F#m7"f4 c4|"G"B2d2 g2b2|"E7"a2^g2 e4|"A7"a2g2 e2c2|"A7"A4 z4|
 "Dmaj7"f3d A2d2|"Bm7"f3e d4|"Em7"g3e B2e2|"A7"g3f e4|"Dmaj7"f2a2 "D7"=c'2a2|"G"b3a "Gm6"g2e2|"Em7"f2e2 "A7"c2e2|"D"d4 z4|''', key='D')
# "Daisy Bell", Harry Dacre, 1892
tune('daisy', '''"C"g6|"C"e6|"C"c6|"C"G6|"F"A2B2c2|"F"A4c2|"C"G6|"C"z6|"G7"d6|"C"g6|"Am"e6|"Am"c6|"D7"A2B2c2|"G7"d4e2|"G7"d6|"G7"z4e2|
 "F"f2e2d2|"C"g4e2|"G7"d2c4|"C"z4d2|"C"e4c2|"F"A4c2|"C"A2G4|"C"z4G2|"C"c4e2|"G7"d4G2|"C"c4e2|"G7"d2e2f2|"C"g2e2c2|"G7"d4G2|"C"c6|"C"z6|''', key='C', meter='3/4')
tune('switchyard', '''"G"D2G2 B2d2|"G"e2d2 B2G2|"G"D2G2 B2d2|"D7"e2d2 A4|"G"D2G2 B2d2|"C"e2g2 e2c2|"G/D"d2B2 "D7"A2F2|"G"G6z2|
 "C"e3c g2e2|"G"d3B g2d2|"C"e3c g2e2|"D7"f2e2 d2A2|"C"e3c g2e2|"G"d2g2 "Em"b2g2|"A7"a2e2 ^c2e2|"D7"d6z2|
 "G"D2G2 B2d2|"G7"=f2d2 B2G2|"C"E2G2 c2e2|"Cm"_e2c2 G4|"G/D"D2G2 B2d2|"Em"e2g2 e2B2|"Am7"c2A2 "D7"F2A2|"G"G6z2|''', key='G')
tune('hornpipe', '''"D"d>ef>d a2f2|"A7"g>ag>f e2c2|"D"d>ef>d a2f2|"A7"e>fe>c A4|"D"d>ef>d a2d'2|"G"b>ag>f "Em"e2g2|"D/A"f>ed>f "A7"e>dc>e|"D"d2A2 d4|
 "Bm"b2f2 d>ef>d|"F#m"a2f2 c4|"G"B>cd>e g2b2|"D"a>gf>e d4|"Bm"b2f2 d>ef>d|"Em"g2e2 B2e2|"A7"c>de>f g2e2|"A7"a2A2 A4|
 "D"d>ef>d a2f2|"A7"g>ag>f e2c2|"D"d>ef>d a2f2|"A7"e>fe>c A4|"D"d>ef>d a2d'2|"G"b>ag>f "Em"e2g2|"D/A"f>ed>f "A7"e>dc>e|"D"d2f2 d4|''', key='D')
# The gallop from "Orpheus in the Underworld", Jacques Offenbach, 1858; the middle part is new
tune('cancan', '''"C"c4 "G7"dfed|"C"g2g2 gaef|"G7"d2d2 dfed|"C"cc'ba "G7"gfed|"C"c4 "G7"dfed|"C"g2g2 gaef|"G7"d2d2 dfed|"C"cg "G7"de "C"c2z2|
 "F"a2a2 "C"g2e2|"G7"f2d2 "C"e2c2|"F"a2a2 "C"g2e2|"D7"^f2a2 "G7"g4|"Am"c'2a2 "Em"b2g2|"F"a2f2 "C"g2e2|"Dm"f2d2 "Am"e2c2|"D7"d2^f2 "G7"g4|
 "C"c4 "G7"dfed|"C"g2g2 gaef|"G7"d2d2 dfed|"C"cc'ba "G7"gfed|"C"c4 "G7"dfed|"C"g2g2 gaef|"G7"d2d2 dfed|"C"cg "G7"de "C"c2z2|''', key='C')
# "Für Elise", Ludwig van Beethoven, 1810
tune('elise', '''"N"e^deB=dc|"Am"A2zCEA|"E7"B2zE^GB|"Am"c2zEe^d|"N"e^deB=dc|"Am"A2zCEA|"E7"B2zEcB|"Am"A2zBcd|"C"e2zGfe|"G7"d2zFed|"Am"c2zEdc|"E7"B2zEe2|"E7"z2e2e'2|"E7"e2z^de^d|
 "N"e^deB=dc|"Am"A2zCEA|"E7"B2zE^GB|"Am"c2zEe^d|"N"e^deB=dc|"Am"A2zCEA|"E7"B2zEcB|"Am"A2zBcd|"C"e2zGfe|"G7"d2zFed|"Am"c2zEdc|"E7"B2zEe2|"E7"z2e2e'2|"E7"e2z^de^d|
 "N"e^deB=dc|"Am"A2zCEA|"E7"B2zE^GB|"Am"c2zEe^d|"N"e^deB=dc|"Am"A2zCEA|"E7"B2zEcB|"Am"A2z2e^d|''', key='Am', meter='3/8', L='1/16', beat='1/8')
tune('lantern', '''"Em"B3e2f|"Em"g3f2e|"C"e3g2e|"B7"f3^d3|"Em"e3g2a|"Em/D"b3a2g|"Am"a2ge2c|"B7"B6|"G"b3g2b|"D"a3f2d|"Am"c3e2a|"Em"g3e3|"C"e2gc'2b|"G/B"b2gd3|"Am6"c2e"B7"f2^d|"Em"e6|
 "Em"B3e2f|"Em"g3f2e|"C"e3g2e|"B7"f3^d3|"Em"e3g2a|"C"b3c'2a|"Am"g2e"B7"f2^d|"Em"e6|''', key='Em', meter='6/8', beat='3/8')
tune('rainbow', '''"G"G2B2 d4|"C"e2c2 g4|"G/B"d2B2 g2d2|"D"A6z2|"Em"G2B2 e4|"C"e2d2 c2e2|"G/D"d2B2 "D7"A2F2|"G"G6z2|"Em"g2f2 e2B2|"Bm"f2d2 B4|"C"e2c2 G2c2|"G"B4 d4|"Am"c2e2 a2e2|"G/B"d2g2 b2g2|"C"e2g2 "D7"f2a2|"G"g4 d4|
 "G"G2B2 d4|"C"e2c2 g4|"G/B"d2B2 g2d2|"D"A6z2|"Em"G2B2 e4|"Cm"_e2c2 G2c2|"G/D"d2B2 "D7"A2F2|"G"G6z2|''', key='G')
# First part: "The Irish Washerwoman", traditional, printed 1792
tune('jig', '''"G"BGGDGG|"G"BGBdcB|"Am"cAAEAA|"D7"cAcedc|"G"BGGDGG|"G"BGBdcB|"C"cBc"D7"Adc|"G"BGGG3|"G"gbgdgd|"G"Bdgbag|"D"fafdfd|"D"Adfagf|"Em"egeBeB|"C"cecGcG|"D7"Adfagf|"G"g3d3|
 "G"BGGDGG|"G"BGBdcB|"Am"cAAEAA|"D7"cAcedc|"G"BGGDGG|"G"BGBdcB|"C"cBc"D7"Adc|"G"BGGG3|"Em"gbgege|"Bm"fafdBd|"C"egecGc|"G"dgdBGB|"Am"cecAcA|"G"BdBGBG|"D7"Adfagf|"G"g3G3|''', key='G', meter='6/8', beat='3/8')
tune('vault', '''"Cm"c2zG e2zc|"Cm"^f2g2 z4|"Fm"a2zf c2zf|"G7"^f2g2 z4|"Cm"c2zG e2zc|"Ab7"^f2e2 c2e2|"D7"d2^f2 "G7"=f2=B2|"Cm"c2z2 z4|
 "Fm"z2f2 a2c'2|"Bb7"b3a f4|"Eb"z2e2 g2b2|"Ab"a3g e4|"Dm7b5"z2d2 f2a2|"G7"g2f2 d2=B2|"Cm"c2e2 "Ab7"^f2e2|"G7"d4 z4|
 "Cm"c2zG e2zc|"Cm"^f2g2 z4|"Fm"a2zf c2zf|"G7"^f2g2 z4|"Cm"c2zG e2zc|"Ab7"^f2e2 c2e2|"D7"d2^f2 "G7"=f2=B2|"Cm"c2G2 C4|''', key='Cm')
tune('dolls', '''"Am"e3d c2d2|"Am"e2A2 A4|"Dm"f3e d2e2|"Dm"f2A2 A4|"E7"^g2e2 B2d2|"Am"c2B2 A2c2|"E7"B2e2 ^G2B2|"Am"A4 z4|"C"g4 e2g2|"G7"f2d2 B4|"C"e2g2 c'2b2|"E7"b2^g2 e4|"Am"a2e2 "Dm"f2d2|"Am"c2e2 "E7"d2B2|"Am"A2c2 "E7"B2^G2|"Am"A4 A4|
 "Am"e3d c2d2|"Am"e2A2 A4|"Dm"f3e d2e2|"Dm"f2A2 A4|"E7"^g2e2 B2d2|"Am"c2e2 a2e2|"E7"d2B2 ^G2B2|"Am"A4 a4|''', key='Am')
tune('dinosaur', '''"C"C2z2 G2z2|"C"E2F2 ^F2G2|"F"A2z2 c2z2|"C"G2E2 C4|"C"C2z2 G2z2|"A7"^c2e2 A4|"D7"^F2A2 "G7"B2d2|"C"c2G2 C4|"Am"c3B A2E2|"Em"G3F E4|"F"A3G F2C2|"C"E3D C4|"Dm7"D2F2 A2c2|"G7"B2A2 G2F2|"C"E2G2 "A7"^c2A2|"D7"d2^F2 "G7"G4|
 "C"C2z2 G2z2|"C"E2F2 ^F2G2|"F"A2z2 c2z2|"Fm"_A2F2 C4|"C"C2z2 G2z2|"A7"^c2e2 A4|"D7"^F2A2 "G7"B2d2|"C"c4 C4|''', key='C')
tune('island', '''"F"zc2c A2F2|"Bb"zd2d B2F2|"C7"ze2e c2G2|"F"A3c-c4|"F"zc2c A2c2|"Bb"zd2f-f2d2|"C7"zc2B G2E2|"F"F3F-F4|"Dm"zf2e d2A2|"Am"ze2d c2A2|"Bb"zd2c B2F2|"F"A2c2 F4|"Dm"zf2e d2f2|"G7"z=B2d g2f2|"C7"ze2d c2B2|"C7"G2E2 C4|
 "F"zc2c A2F2|"Bb"zd2d B2F2|"C7"ze2e c2G2|"F"A3c-c4|"F"zc2c A2c2|"Bb"zd2f-f2d2|"C7"zc2B G2E2|"F"F3f-f4|''', key='F')
tune('cloud', '''"Eb"g4b2|"Bb/D"f6|"Cm"e4g2|"Gm/Bb"d6|"Ab"c4e2|"Eb/G"B4e2|"Fm7"a4g2|"Bb7"f6|"Eb"g4b2|"G7/B"=b4g2|"Cm"c'4g2|"Cm/Bb"e6|"Ab"a4c'2|"Eb/Bb"b4g2|"Bb7"f4d2|"Eb"e6|
 "Ab"c'4b2|"Ab"a4e2|"Eb/G"b4a2|"Eb/G"g4e2|"Fm7"a4g2|"Fm7"f4c2|"Bb7"d2f2a2|"Bb7"b6|"Eb"g4b2|"G7/B"=b4g2|"Cm"c'4g2|"Abm"_c'4_a2|"Eb/Bb"g4e2|"Bb7"f4d2|"Eb"e6|"Eb"z6|''', key='Eb', meter='3/4')
tune('sweetheart', '''"D"f4d2|"A/C#"e4c2|"Bm"d4f2|"F#m/A"c6|"G"B4d2|"D/F#"A4f2|"Em7"g4f2|"A7"e6|"D"f4a2|"F#7"^a4f2|"Bm"b4f2|"D7/A"=c'4a2|"G"b4g2|"Gm"_b4g2|"A7"a2e2c2|"D"d6|
 "Bm"d2f2b2|"Bm/A"a6|"G"d2g2b2|"D/F#"a4f2|"Em"e2g2b2|"B7"a4f2|"E7"^g4e2|"A7"a6|"D"f4a2|"F#7"^a4f2|"Bm"b4f2|"D7/A"=c'4a2|"G"b4g2|"Gm"_b4g2|"A7"e2g2c2|"D"d6|''', key='D', meter='3/4')
# ----- days to celebrate -----
tune('jingle', '''"G"B2B2 B4|"G"B2B2 B4|"G"B2d2 G3A|"G"B8|"C"c2c2 c3c|"G"c2B2 B2BB|"A7"B2A2 A2B2|"D7"A4 d4|"G"B2B2 B4|"G"B2B2 B4|"G"B2d2 G3A|"G"B8|"C"c2c2 c3c|"G"c2B2 B2BB|"D7"d2d2 c2A2|"G"G8|
 "G"DBAG "G"D4|"G"DBAG "C"E4|"C"EcBA "D7"F4|"D7"dd=cA "G"B4|"G"DBAG "G"D4|"G"DBAG "C"E4|"C"EcBA "D7"dddd|"D7"edcA "G"G4|''', key='G')
tune('deck', '''"F"c3B A2G2|"F"F2G2 A2F2|"C7"GABG "F"A3G|"C7"F2E2 "F"F4|"F"c3B A2G2|"F"F2G2 A2F2|"C7"GABG "F"A3G|"C7"F2E2 "F"F4|"C7"G3A B2G2|"F"A3B "C"c2G2|"F"A=Bc2 "Dm"de f2|"C"e2"G7"d2 "C"c4|"F"c3B A2G2|"F"F2G2 A2F2|"Bb"dddd "F"c3B|"C7"A2G2 "F"F4|''', key='F')
tune('auld', '''"F"F3F F2A2|"C7"G3F G2A2|"F"F3F A2c2|"Bb"d6d2|"F"c3A A2F2|"C7"G3F G2A2|"Dm"F3D "Gm"D2"C7"C2|"F"F6d2|"F"c3A A2F2|"C7"G3F G2d2|"F"c3A A2c2|"Bb"d6f2|"F"c3A A2F2|"C7"G3F G2A2|"Dm"F3D "Gm"D2"C7"C2|"F"F6C2|''', key='F')
tune('birthday', '''"C"A2G2c2|"G7"B4G>G|"G7"A2G2d2|"C"c4G>G|"C"g2e2c2|"F"B2A2f>f|"C"e2c2"G7"d2|"C"c4z2|"F"a4f2|"C"g4e2|"G7"f2e2d2|"C"e4c2|"F"a4f2|"C"g4e2|"D7"d2^f2a2|"G7"g4G>G|
 "C"A2G2c2|"G7"B4G>G|"G7"A2G2d2|"C"c4G>G|"C"g2e2c2|"F"B2A2f>f|"C"e2c2"G7"d2|"C"c4G>G|''', key='C', meter='3/4')
tune('yankee', '''"G"G2G2 A2B2|"G"G2B2 "D7"A2D2|"G"G2G2 A2B2|"G"G4 "D7"F2D2|"G"G2G2 A2B2|"C"c2B2 A2G2|"D7"F2D2 E2F2|"G"G4 G4|"C"E3F E2D2|"C"E2F2 G4|"G"D3E D2C2|"G"B,4 D4|"C"E3F E2D2|"C"E2F2 G2E2|"G"D2G2 "D7"F2A2|"G"G4 G4|''', key='G')
tune('gifts', '''"F"F2F2 FGAB|"F"c2c2 A2GA|"C7"G2G2 GAGE|"C7"C2D2 E2C2|"F"F2FE FGAB|"C"G2GA "F"c4|"F"c2BA "C7"G2AG|"F"F4 z4|"F"c4 A2GA|"Bb"B2A2 "F"A2F2|"C7"G2G2 GAGE|"C7"C2D2 E2C2|"F"c4 "Bb"d2cB|"F"A2A2 "C"G2FG|"F"A2AG "C7"F2E2|"F"F4 z4|''', key='F')
# "In the Hall of the Mountain King", Edvard Grieg, 1875
tune('spooky', '''"Am"ABcd eceg|"B7"^dB^d2 "Bb"=d_Bd2|"Am"ABcd ecea|"C"gece g4|"Am"ABcd ece2|"B7"^dB^d2 "Bb"=d_Bd2|"Am"ABcd ecea|"C"gece g4|"E"e^f^gab^gb2|"Eaug"c'^gc'2 "E"b^gb2|"E"e^f^gab^gb^g|"Eaug"c'^gc'^g "E"b4|"E"e^f^gab^gb2|"Eaug"c'^gc'2 "E"b^gb2|"E"e^f^gab^gb^g|"Eaug"c'^gc'^g "E"b4|
 "Am"ABcd ece2|"B7"^dB^d2 "Bb"=d_Bd2|"Am"ABcd ecea|"C"gece g4|"Am"ABcd ece2|"B7"^dB^d2 "Bb"=d_Bd2|"Am"ABcd ecea|"E7"^gfed "Am"A4|''', key='Am')
# Minuet in G, Christian Petzold, about 1725
tune('minuet', '''"G"d2GABc|"G"d2G2G2|"C"e2cdef|"G"g2G2G2|"Am"c2dcBA|"G"B2cBAG|"D7"F2GABG|"D"A6|"G"d2GABc|"G"d2G2G2|"C"e2cdef|"G"g2G2G2|"Am"c2dcBA|"G"B2cBAG|"D7"A2BAGF|"G"G6|
 "G"b2gabg|"D"a2defd|"Em"g2efgd|"A7"^c2B^cA2|"A7"AB^cdef|"D"g2f2e2|"A7"f2A2^c2|"D"d6|"G"d2GFG2|"C"e2GFG2|"G"d2c2B2|"D7"AGFGA2|"G"DEFGAB|"Am"c2B2A2|"G"Bd"D7"G2F2|"G"G6|''', key='G', meter='3/4')
