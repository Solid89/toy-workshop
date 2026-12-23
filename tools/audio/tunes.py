"""The holiday tunes, written in ABC; lofi.py slows them down. All long out of copyright or original to this game (birthday, sweetheart)."""
from score import *
T = {}
def tune(name, abc, **k): T[name] = Tune(abc, **k); return T[name]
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
