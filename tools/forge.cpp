/* Builds campaign boards. Random layouts are improved step by step; every candidate is solved by a best-first search in whole
   drags, as played, and scored by how often even the shortest solution must first move a block aside.
   A fast mirror of the rules in geometry.js: every result is replayed by the real engine in tools/collect.cjs before it is kept.
   Build and run:  g++ -O3 -march=native -std=c++17 -o forge tools/forge.cpp && ./forge from to step out-dir [seconds per level] */
#include <bits/stdc++.h>
using namespace std;
typedef unsigned __int128 B; typedef uint64_t u64; typedef uint8_t u8;
enum { O, H2, V2, H3, V3, A, BB, CC, D, Q, SHAPES };
enum { RED, BLUE, YELLOW, GREEN, PURPLE, WOOD = 8, RAINBOW = 9 };
enum { LEFT, RIGHT, UP, DOWN };
const char *SHAPE[] = {"o","h2","v2","h3","v3","a","b","c","d","q"}, *SIDE[] = {"left","right","top","bottom"}, *WAY[] = {"left","right","up","down"};
const char *COLOR[] = {"red","blue","yellow","green","purple","","","","wood","rainbow"}, *MOVE[] = {"","horizontal","vertical","left","right","up","down"};
const vector<pair<int,int>> CELLS[SHAPES] = {{{0,0}},{{0,0},{1,0}},{{0,0},{0,1}},{{0,0},{1,0},{2,0}},{{0,0},{0,1},{0,2}},{{0,0},{0,1},{1,1}},{{1,0},{0,1},{1,1}},{{0,0},{1,0},{0,1}},{{0,0},{1,0},{1,1}},{{0,0},{1,0},{0,1},{1,1}}};
const int SW[] = {1,2,1,3,1,2,2,2,2,2}, SH[] = {1,1,2,1,3,2,2,2,2,2};
const int TURN[SHAPES][3] = {{O,0,0},{V2,0,0},{H2,0,0},{V3,1,-1},{H3,-1,1},{CC,0,0},{A,0,0},{D,0,0},{BB,0,0},{Q,0,0}};
const int ALLOW[] = {15,3,12,1,2,4,8}, DX[] = {-1,1,0,0}, DY[] = {0,0,-1,1};
static inline B bit(int i) { return (B)1 << i; }

// Time limits count processor time, so a busy machine makes a run longer, never the boards weaker.
static double cpu() { timespec t; clock_gettime(CLOCK_PROCESS_CPUTIME_ID, &t); return t.tv_sec + t.tv_nsec*1e-9; }
struct Piece { int shape=0, color=0, x=0, y=0, move=0, thaw=0, wrap=0, order=0, key=0, lock=0, crate=-1, inner=-1, core=-1, tied=0, alarm=0, bonus=0; bool screwed=false, driver=false, turns=false, raw=false, gold=false;
  bool plain() const { return !move && !thaw && !wrap && !order && !key && !lock && crate < 0 && inner < 0 && !tied && !screwed && !driver && !turns && !raw && color < WOOD; } };
struct Gate { int side, start, span, color, swap=-1, opens=0, lock=0; bool has(int c) const { return c == color || c == swap; } };
struct Crate { int x, y, w, h, open; };
struct Fit { int x, y, v; };
struct Level { int n, C, R; vector<Piece> p; vector<Gate> g; vector<Crate> cr; vector<Fit> posts, bars, pots, rats; Fit button{-1,-1,0}; int barGate = -1, goal = 0; bool dark = false, misty = false; };

// ----- every placement of every shape on one size of board -----
struct Tab { B mask[SHAPES][81], sweep[SHAPES][81][4]; bool ok[SHAPES][81]; };
const Tab &table(int C, int R) {
  static unique_ptr<Tab> all[10][10]; auto &t = all[C][R]; if (t) return *t; t = make_unique<Tab>();
  for (int s = 0; s < SHAPES; s++) for (int i = 0; i < C*R; i++) { int x = i%C, y = i/C; t->mask[s][i] = 0; t->ok[s][i] = x+SW[s] <= C && y+SH[s] <= R; for (int d = 0; d < 4; d++) t->sweep[s][i][d] = 0; if (!t->ok[s][i]) continue;
    for (auto [a,b] : CELLS[s]) t->mask[s][i] |= bit((y+b)*C+x+a);
    for (int d = 0; d < 4; d++) for (int k = 1; k <= 9; k++) for (auto [a,b] : CELLS[s]) { int X = x+a+DX[d]*k, Y = y+b+DY[d]*k; if (X >= 0 && Y >= 0 && X < C && Y < R) t->sweep[s][i][d] |= bit(Y*C+X); } }
  return *t;
}

// ----- search -----
struct St { u8 p[30], f[30], b; };                             // place of each block (255: gone), its stage (shells peeled, paint, quarter turns), button down
struct Drag { u8 i, kind, to, side, gate; };                   // kind 0 slide, 1 leave, 2 peel, 3 turn; `to`: where it is carried before leaving
struct Result { bool found = false; int len = 0, bound = 0, least = 0, gift = 0; bool proven = false; vector<Drag> drags; };
struct Solver {
  const Level &L; const int C, R, N; const Tab &T; B posts=0, bars=0, btn=0, ratNot[4]={0,0,0,0}, rats=0, pots=0; vector<B> crate, pot; int need[30], owner[9], driver[9], mate[30], forms[30][4], shiftx[30][4], shifty[30][4];
  int exits, line; B occ, m[30];
  Solver(const Level &l) : L(l), C(l.C), R(l.R), N(l.p.size()), T(table(l.C,l.R)) {
    auto at = [&](const Fit &f) { return bit(f.y*C+f.x); };
    for (auto &f : L.posts) posts |= at(f); for (auto &f : L.bars) bars |= at(f); if (L.button.x >= 0) btn = at(L.button);
    for (auto &f : L.pots) { pot.push_back(at(f)); pots |= at(f); } for (auto &f : L.rats) { rats |= at(f); for (int d = 0; d < 4; d++) if (d != f.v) ratNot[d] |= at(f); }
    for (auto &c : L.cr) { B r = 0; for (int y = c.y; y < c.y+c.h; y++) for (int x = c.x; x < c.x+c.w; x++) r |= bit(y*C+x); crate.push_back(r); }
    fill(owner, owner+9, -1); fill(driver, driver+9, -1);
    for (int i = 0; i < N; i++) { auto &p = L.p[i]; need[i] = max(p.thaw, p.crate >= 0 ? L.cr[p.crate].open : 0); if (p.key) owner[p.key] = i; if (p.driver) driver[p.color] = i; mate[i] = -1;
      if (p.tied) for (int j = 0; j < N; j++) if (j != i && L.p[j].tied == p.tied) mate[i] = j;
      forms[i][0] = p.shape; for (int k = 1; k < 4; k++) forms[i][k] = p.turns ? TURN[forms[i][k-1]][0] : p.shape; }
  }
  int form(const St &s, int i) const { return L.p[i].turns ? forms[i][s.f[i]] : L.p[i].shape; }
  int paint(const St &s, int i) const { auto &p = L.p[i]; if (p.raw) return s.f[i] ? L.pots[s.f[i]-1].v : -1; if (p.inner >= 0) return s.f[i] == 0 ? p.color : s.f[i] == 1 ? p.inner : p.core; return p.color; }
  int layers(const St &s, int i) const { auto &p = L.p[i]; return p.inner < 0 ? 0 : (p.core >= 0 ? 2 : 1) - s.f[i]; }
  void read(const St &s) {
    exits = 0; line = 99; occ = posts; for (int i = 0; i < N; i++) if (s.p[i] == 255) exits++; else { occ |= m[i] = T.mask[form(s,i)][s.p[i]]; if (L.p[i].order) line = min(line, L.p[i].order); }
    for (size_t k = 0; k < crate.size(); k++) if (L.cr[k].open > exits) occ |= crate[k];
  }
  bool stuck(const St &s, int i) const { auto &p = L.p[i]; return need[i] > exits || (p.lock && s.p[owner[p.lock]] != 255) || (p.screwed && s.p[driver[p.color]] != 255); }
  bool stays(const St &s, int i) const { auto &p = L.p[i]; return (p.raw && !s.f[i]) || p.wrap > exits || (p.order && p.order > line); }
  int remaining(const St &s) const { int r = 0; for (int i = 0; i < N; i++) if (s.p[i] != 255) r += 1 + layers(s,i) + (L.p[i].raw && !s.f[i]); return r; }
  // Every square one held block can be carried to. q: squares in order of discovery, with the step that led to each.
  int q[81], came[81], step[81], qn; B others;
  void reach(const St &s, int i) {
    int j = mate[i] >= 0 && s.p[mate[i]] != 255 ? mate[i] : -1, sh = form(s,i), at = s.p[i], sj = j >= 0 ? form(s,j) : 0; others = occ & ~(m[i] | (j >= 0 ? m[j] : 0)); const B gate = s.b ? 0 : bars; const bool dip = L.p[i].raw && !s.f[i];
    B seen = bit(at); q[0] = at; came[0] = -1; qn = 1; const int allow = ALLOW[L.p[i].move];
    for (int k = 0; k < qn; k++) { int c = q[k], x = c%C, y = c/C; B own = T.mask[sh][c]; int cj = 0; if (j >= 0) { cj = s.p[j]+c-at; own |= T.mask[sj][cj]; } if (dip && k && (own & pots)) continue;
      for (int d = 0; d < 4; d++) { if (!(allow >> d & 1)) continue; int X = x+DX[d], Y = y+DY[d]; if (X < 0 || Y < 0 || X+SW[sh] > C || Y+SH[sh] > R) continue; int t = Y*C+X; if (seen & bit(t)) continue; B now = T.mask[sh][t];
        if (j >= 0) { int xj = cj%C+DX[d], yj = cj/C+DY[d]; if (xj < 0 || yj < 0 || xj+SW[sj] > C || yj+SH[sj] > R) continue; now |= T.mask[sj][yj*C+xj]; }
        if (now & others) continue; B in = now & ~own; if ((in & gate) || (in & ratNot[d])) continue; seen |= bit(t); came[qn] = k; step[qn] = d; q[qn++] = t; } }
  }
  int leave(const St &s, int i, int at, int side) const {      // the gate that takes block i from square `at`, or -1
    auto &p = L.p[i]; if (!(ALLOW[p.move] >> side & 1)) return -1; int sh = form(s,i), x = at%C, y = at/C, v = side < 2, lo = v ? y : x, hi = lo + (v ? SH[sh] : SW[sh]), col = paint(s,i), hit = -1;
    for (size_t k = 0; k < L.g.size() && hit < 0; k++) { auto &g = L.g[k]; if (g.side == side && lo >= g.start && hi <= g.start+g.span && (col == RAINBOW || g.has(col)) && g.opens <= exits && !(g.lock && s.p[owner[g.lock]] != 255)) hit = k; }
    if (hit < 0) return -1; B sweep = T.sweep[sh][at][side], own = T.mask[sh][at], rest = others; int j = mate[i];
    if (j >= 0 && s.p[j] != 255) { int cj = s.p[j]+at-s.p[i], sj = form(s,j); auto rim = [&](int c, int f) { return side == LEFT ? c%C : side == RIGHT ? C-c%C-SW[f] : side == UP ? c/C : R-c/C-SH[f]; }; if (min(rim(at,sh), rim(cj,sj)) > 0) return -1; rest |= T.mask[sj][cj]; }
    if (sweep & rest) return -1; B in = sweep & ~own; if ((!s.b && (in & bars)) || (in & ratNot[side])) return -1; return hit;
  }
  void land(St &n, int i) const { B own = T.mask[form(n,i)][n.p[i]]; if (L.p[i].raw && !n.f[i]) for (size_t k = 0; k < pot.size(); k++) if (own & pot[k]) { n.f[i] = k+1; break; } if (own & btn) n.b = 1; }
  St carry(const St &s, int i, int to) const { St n = s; int j = mate[i]; if (j >= 0 && s.p[j] != 255) { n.p[j] = s.p[j]+to-s.p[i]; n.p[i] = to; land(n,i); land(n,j); } else { n.p[i] = to; land(n,i); } return n; }
  St depart(const St &s, int i, int at, int side, u8 &kind) const {
    St n = s; int j = mate[i]; if (j >= 0 && s.p[j] != 255) n.p[j] = s.p[j]+at-s.p[i];
    if (layers(s,i) > 0) { int sh = form(s,i), x = at%C, y = at/C; x = side == LEFT ? 0 : side == RIGHT ? C-SW[sh] : x; y = side == UP ? 0 : side == DOWN ? R-SH[sh] : y; n.p[i] = y*C+x; land(n,i); n.f[i]++; kind = 2; } else { n.p[i] = 255; kind = 1; }
    return n;
  }
  // Leaving only ever frees space, so whatever can go, goes at once. Blocks on a rope wait for a deliberate choice.
  St settle(St s, vector<Drag> &path) {
    for (bool again = true; again;) { again = false; read(s);
      for (int i = 0; i < N && !again; i++) { if (s.p[i] == 255 || stuck(s,i) || stays(s,i) || layers(s,i) > 0 || (mate[i] >= 0 && s.p[mate[i]] != 255)) continue; reach(s,i);
        for (int k = 0; k < qn && !again; k++) for (int d = 0; d < 4; d++) { int g = leave(s,i,q[k],d); if (g < 0) continue; u8 kind; St n = depart(s,i,q[k],d,kind); path.push_back({(u8)i,kind,(u8)q[k],(u8)d,(u8)g}); s = n; again = true; break; } } }
    return s;
  }
  static u64 hash(const St &s) { u64 h = 1469598103934665603ull, v[8] = {}; memcpy(v, &s, sizeof(St)); for (u64 x : v) { h ^= x; h *= 0x9E3779B97F4A7C15ull; h ^= h >> 29; } return h ? h : 1; }
  struct Node { St s; int up, from; u8 g, n; };
  Result solve(int w2, double ms, size_t cap) {                // priority 2*drags + w2*blocks left; w2 = 2 is exact
    Result r; const double t0 = cpu(); vector<Node> nodes; vector<Drag> pool; vector<vector<int>> heap; size_t low = 0; vector<u64> keys(1<<14); vector<u8> best(1<<14); size_t used = 0;
    auto grow = [&] { vector<u64> k2(keys.size()*4); vector<u8> b2(k2.size()); for (size_t i = 0; i < keys.size(); i++) if (keys[i]) { size_t j = keys[i] & (k2.size()-1); while (k2[j]) j = (j+1) & (k2.size()-1); k2[j] = keys[i]; b2[j] = best[i]; } keys.swap(k2); best.swap(b2); };
    auto slot = [&](u64 h) { size_t j = h & (keys.size()-1); while (keys[j] && keys[j] != h) j = (j+1) & (keys.size()-1); return j; };
    vector<Drag> path; auto add = [&](const St &raw, int up, int g) { St s = settle(raw, path); g += path.size(); u64 h = hash(s); size_t j = slot(h); if (keys[j] && best[j] <= g) return; if (!keys[j]) { keys[j] = h; if (++used*2 > keys.size()) { best[j] = g; grow(); j = slot(h); } } best[j] = g;
      size_t f = 2*g + w2*remaining(s); if (f >= heap.size()) heap.resize(f+1); if (f < low) low = f; nodes.push_back({s,up,(int)pool.size(),(u8)g,(u8)path.size()}); pool.insert(pool.end(), path.begin(), path.end()); heap[f].push_back(nodes.size()-1); };
    St s; memset(&s, 0, sizeof s); for (int i = 0; i < N; i++) s.p[i] = L.p[i].y*C+L.p[i].x; r.least = remaining(s); add(s,-1,0); r.gift = path.size(); long popped = 0;
    for (;;) {
      while (low < heap.size() && heap[low].empty()) low++; if (low >= heap.size()) return r; r.bound = max(r.bound, (int)(low+1)/2);
      if ((++popped & 15) == 0 && (nodes.size() > cap || (cpu()-t0)*1000 > ms)) return r;
      int id = heap[low].back(); heap[low].pop_back(); s = nodes[id].s; int g = nodes[id].g; if (best[slot(hash(s))] < g) continue;
      if (!remaining(s)) { r.found = true; r.len = g; for (int k = id; k >= 0; k = nodes[k].up) r.drags.insert(r.drags.begin(), pool.begin()+nodes[k].from, pool.begin()+nodes[k].from+nodes[k].n); return r; }
      for (int i = 0; i < N; i++) { read(s); if (s.p[i] == 255 || stuck(s,i)) continue;
        if (L.p[i].turns) { int sh = form(s,i), x = s.p[i]%C+TURN[sh][1], y = s.p[i]/C+TURN[sh][2], to = TURN[sh][0]; if (x >= 0 && y >= 0 && x+SW[to] <= C && y+SH[to] <= R) { B now = T.mask[to][y*C+x]; if (!(now & (occ & ~m[i])) && !(now & ~m[i] & ((s.b ? 0 : bars) | rats))) { St n = s; n.p[i] = y*C+x; n.f[i] = (s.f[i]+1)%4; land(n,i); path = {{(u8)i,3,n.p[i],0,0}}; add(n,id,g); read(s); } } }
        reach(s,i); const int count = qn; int spots[81]; copy(q, q+qn, spots); const bool deliberate = !stays(s,i) && (layers(s,i) > 0 || (mate[i] >= 0 && s.p[mate[i]] != 255));
        if (deliberate) { vector<array<int,3>> outs; for (int k = 0; k < count; k++) for (int d = 0; d < 4; d++) { int gt = leave(s,i,spots[k],d); if (gt >= 0) outs.push_back({spots[k],d,gt}); }
          if (layers(s,i) > 0 && outs.size() > 3) outs.resize(3); for (auto &o : outs) { u8 kind; St n = depart(s,i,o[0],o[1],kind); path = {{(u8)i,kind,(u8)o[0],(u8)o[1],(u8)o[2]}}; add(n,id,g); } }
        if (mate[i] >= 0 && mate[i] < i && s.p[mate[i]] != 255) continue; // the pair moves as one: one of them is enough
        for (int k = 1; k < count; k++) { path = {{(u8)i,0,(u8)spots[k],0,0}}; add(carry(s,i,spots[k]),id,g); } }
    }
  }
  // Fewest drags. `worth`: give up at once when even the first rough solution is already easier than this.
  Result drags(double ms, double worth, size_t cap = 1500000) {
    Result best; for (int w : {8,5,3}) { Result r = solve(w, ms*(w == 3 ? .3 : .15), cap); if (r.found && (!best.found || r.len < best.len)) best = r; if (best.found && best.len-best.least < worth) return Result(); if (!best.found && w == 5) return best; } if (best.len == best.least) { best.proven = true; best.bound = best.len; return best; }
    Result exact = solve(2, ms, cap); if (exact.found) { exact.proven = true; exact.bound = exact.len; return exact; } best.bound = max(best.least, exact.bound); return best;
  }
  // The answer as straight steps the real engine can replay.
  string replay(const vector<Drag> &list, vector<int> &legs) {
    St s; memset(&s, 0, sizeof s); for (int i = 0; i < N; i++) s.p[i] = L.p[i].y*C+L.p[i].x; string out; auto put = [&](const string &t) { if (!out.empty()) out += ','; out += t; };
    for (auto &d : list) { read(s); string id = "{\"pieceId\":\"p" + to_string(d.i+1) + "\""; int n = 0;
      if (d.kind == 3) { int sh = form(s,d.i); s.p[d.i] = (s.p[d.i]/C+TURN[sh][2])*C+s.p[d.i]%C+TURN[sh][1]; s.f[d.i] = (s.f[d.i]+1)%4; land(s,d.i); put(id + ",\"action\":\"turn\"}"); legs.push_back(1); continue; }
      reach(s,d.i); int k = 0; while (q[k] != d.to) k++; vector<int> steps; for (int a = k; came[a] >= 0; a = came[a]) steps.push_back(step[a]); reverse(steps.begin(), steps.end());
      for (size_t a = 0; a < steps.size();) { size_t b = a; while (b < steps.size() && steps[b] == steps[a]) b++; put(id + ",\"dx\":" + to_string(DX[steps[a]]*(int)(b-a)) + ",\"dy\":" + to_string(DY[steps[a]]*(int)(b-a)) + ",\"action\":\"move\"}"); n++; a = b; }
      if (d.kind == 0) s = carry(s,d.i,d.to); else { int sh = form(s,d.i), x = d.to%C, y = d.to/C, dist = d.side == LEFT ? x+SW[sh] : d.side == RIGHT ? C-x : d.side == UP ? y+SH[sh] : R-y; if (!steps.empty()) { St moved = carry(s,d.i,d.to); moved.f[d.i] = s.f[d.i]; s = moved; }
        put(id + ",\"dx\":" + to_string(DX[d.side]*dist) + ",\"dy\":" + to_string(DY[d.side]*dist) + ",\"action\":\"" + (d.kind == 1 ? "exit" : "peel") + "\",\"gateId\":\"g-" + COLOR[L.g[d.gate].color] + "\"}"); n++; u8 kind; s = depart(s,d.i,d.to,d.side,kind); }
      legs.push_back(n); }
    return out;
  }
};

// ----- making boards -----
static u64 rs; static double rnd() { rs += 0x9E3779B97F4A7C15ull; u64 z = rs; z = (z^(z>>30))*0xBF58476D1CE4E5B9ull; z = (z^(z>>27))*0x94D049BB133111EBull; return ((z^(z>>31))>>11)*(1.0/9007199254740992.0); }
static int irnd(int a, int b) { return a + (int)(rnd()*(b-a+1)); }
template<class V> auto &pick(V &v) { return v[(size_t)(rnd()*v.size())]; }
template<class V> void shuffle_(V &v) { for (size_t i = v.size(); i > 1; i--) swap(v[i-1], v[(size_t)(rnd()*i)]); }
enum Mech { ARROWS, ICE, SHUTTER, CRATE, SCREW, KEYS, SHELL, POSTS, BONUS, WRAP, ORDER, PAINT, TURNS, BUTTON, RATCHET, SWAP, ALARM, DARK, RAINBOWS, TIED, PADLOCK, DOLLS, BIGCRATE, GOLD, MISTY, MECHS };
const char *NAME[] = {"arrows","ice","shutter","crate","screw","keys","shell","posts","bonus","wrap","order","paint","turns","button","ratchet","swap","alarm","dark","rainbow","tied","padlock","dolls","bigcrate","gold","misty"};
const int FIRST[MECHS] = {5,9,14,20,26,51,61,101,126,151,201,251,301,351,401,451,501,551,601,651,701,751,801,851,901};
struct Plan { int C, R, count, colors; double shift, fill; vector<int> mech; bool has(int m) const { return find(mech.begin(), mech.end(), m) != mech.end(); } };
bool clash(int a, int b) { static const vector<pair<int,int>> no = {{DARK,MISTY},{DARK,ALARM},{MISTY,ALARM},{DARK,WRAP},{MISTY,SWAP},{DARK,SWAP},{CRATE,BIGCRATE},{SHELL,DOLLS},{KEYS,PADLOCK},{POSTS,BUTTON},{BUTTON,RATCHET},{PAINT,RATCHET},{PAINT,BUTTON},{CRATE,POSTS},{BIGCRATE,POSTS},{BIGCRATE,PAINT},{BIGCRATE,BUTTON},{BIGCRATE,RATCHET},{GOLD,BONUS},{MISTY,WRAP},{TURNS,TIED}};
  for (auto [x,y] : no) if ((a == x && b == y) || (a == y && b == x)) return true; return a == b; }
Plan plan(int n) {
  Plan p; int w = (n-1)/50+1, i = (n-1)%50+1, r = i%10; double t = (i-1)/49.0; bool gate = r == 0, world = i == 50; p.colors = 5;
  if (n <= 100) { bool one = n <= 50; int size = n <= 9 ? 7 : 8; if (n == 50 || n == 100) size = 9; p.C = p.R = size; p.count = round(one ? 8+15*pow(t,.6) : 18+8*t); p.shift = (one ? 1+3.4*sqrt(t) : 2+3*t) + (world ? 2.5 : 1.5); p.fill = .76;
    if (one) p.mech = n < 14 ? vector<int>{ICE,ARROWS} : n < 26 ? vector<int>{SHUTTER,CRATE} : n < 36 ? vector<int>{SCREW,ICE} : n < 46 ? vector<int>{SHUTTER,SCREW} : vector<int>{CRATE,SCREW,SHUTTER};
    else p.mech = n == 60 ? vector<int>{KEYS,SHUTTER} : n == 70 ? vector<int>{SHELL,KEYS} : n == 80 ? vector<int>{KEYS,SCREW,ICE} : n == 90 ? vector<int>{CRATE,SHELL,ARROWS} : vector<int>{KEYS,SHELL,CRATE}; return p; }
  int fresh = -1; for (int m = POSTS; m < MECHS; m++) if (FIRST[m] == n) { p.mech = {m}; fresh = m; } int own = -1; for (int m = POSTS; m < MECHS; m++) if (m != BONUS && FIRST[m] == (w-1)*50+1) own = m;
  static const int SIZES[][2] = {{7,7},{7,8},{8,7},{8,8},{8,8},{8,8},{7,9},{9,7},{8,9},{9,8},{9,8},{9,9}}; int a = fresh >= 0 ? 0 : gate ? 6 : r == 1 ? 1 : 1, b = fresh >= 0 ? 3 : gate ? 11 : r == 1 ? 5 : 10; auto &z = SIZES[irnd(a,b)]; p.C = z[0]; p.R = z[1];
  p.shift = fresh >= 0 ? 2 : 3 + 2.4*t + .12*(w-3) + (r == 1 ? -1.5 : gate ? 1.5 : r == 5 ? .5 : 0) + (world ? 1.5 : 0); p.fill = (fresh >= 0 ? .62 : .69 + .06*t + .002*(w-3)) + (gate ? .02 : 0);
  if (fresh < 0) { vector<int> old; for (int m = 0; m < MECHS; m++) if (FIRST[m] < n && m != own) old.push_back(m); // newer features come round more often than the oldest
    double u = rnd(); int k = r == 1 ? 1 : gate ? 3 : i < 6 ? 1 : u < .15 ? 1 : u < .72 ? 2 : 3; bool mine = own >= 0 && (gate || i < 6 || r == 5 || rnd() < .62); if (mine) p.mech.push_back(own);
    for (int tries = 0; (int)p.mech.size() < k && tries < 60; tries++) { int m = old[min(old.size()-1, (size_t)(pow(rnd(),.8)*old.size()))]; bool bad = false; for (int o : p.mech) bad |= clash(o,m); if (!bad) p.mech.push_back(m); }
    if (w == 20 && !gate && r != 1 && p.mech.size() < 3 && rnd() < .6) for (int tries = 0; p.mech.size() < 3 && tries < 40; tries++) { int m = pick(old); bool bad = false; for (int o : p.mech) bad |= clash(o,m); if (!bad) p.mech.push_back(m); } }
  if (p.has(DARK)) { p.fill *= .88; p.shift = max(2.,p.shift-1); } p.count = round(p.fill*p.C*p.R/2.12); return p;
}
int spread(const Piece &p, int side) { auto e = [&](int s) { return side < 2 ? SH[s] : SW[s]; }; int v = e(p.shape); if (p.turns) { int s = p.shape; for (int k = 0; k < 3; k++) { s = TURN[s][0]; v = min(v, e(s)); } } return v; }
int needed(const Level &L, int color, int side) { int v = 0; for (auto &p : L.p) { bool mine = p.color == color || p.inner == color || p.core == color; if (p.raw) for (auto &f : L.pots) mine |= f.v == color; if (mine) v = max(v, spread(p,side)); } return v; }
bool beside(const Level &L, const Piece &p, const Gate &g) { if (p.raw || !(p.color == RAINBOW || g.has(p.color))) return false; for (auto [a,b] : CELLS[p.shape]) { int x = p.x+a, y = p.y+b, v = g.side < 2 ? y : x; if ((g.side == LEFT ? x == 0 : g.side == RIGHT ? x == L.C-1 : g.side == UP ? y == 0 : y == L.R-1) && v >= g.start && v < g.start+g.span) return true; } return false; }
bool crowds(const Level &L) { for (auto &p : L.p) if (p.crate < 0) for (auto &g : L.g) if (beside(L,p,g)) return true; return false; }
B cellsOf(const Level &L, const Piece &p) { if (p.x < 0 || p.y < 0 || p.x+SW[p.shape] > L.C || p.y+SH[p.shape] > L.R) return ~(B)0; return table(L.C,L.R).mask[p.shape][p.y*L.C+p.x]; }
B fittings(const Level &L) { B b = 0; for (auto *v : {&L.posts,&L.bars,&L.pots,&L.rats}) for (auto &f : *v) b |= bit(f.y*L.C+f.x); if (L.button.x >= 0) b |= bit(L.button.y*L.C+L.button.x); return b; }
B rect(const Level &L, const Crate &c) { B b = 0; for (int y = c.y; y < c.y+c.h; y++) for (int x = c.x; x < c.x+c.w; x++) b |= bit(y*L.C+x); return b; }
bool sound(const Level &L) {                                   // nothing overlaps, crates hold whole blocks, exits do not share wall
  B used = fittings(L); for (auto &p : L.p) { B m = cellsOf(L,p); if (m == ~(B)0 || (m & used)) return false; used |= m; for (size_t k = 0; k < L.cr.size(); k++) { B r = rect(L,L.cr[k]); if (p.crate == (int)k ? (m & ~r) != 0 : (m & r) != 0) return false; } }
  set<int> wall; for (auto &g : L.g) { if (g.start < 0 || g.start+g.span > (g.side < 2 ? L.R : L.C)) return false; for (int k = 0; k < g.span; k++) if (!wall.insert(g.side*16+g.start+k).second) return false; } return !crowds(L);
}
bool resize(Level &L) { for (auto &g : L.g) { g.span = max(needed(L,g.color,g.side), g.swap >= 0 ? needed(L,g.swap,g.side) : 0); if (!g.span) return false; int len = g.side < 2 ? L.R : L.C; if (g.start+g.span > len) g.start = len-g.span; } return true; }
// Whole boards cut to a shape: '#' is bench. The search finds exits that can still be reached.
const vector<vector<string>> CUTS = {
  {"#...#...#",".........",".........",".........","#.......#","##.....##","###...###","####.####"}, {"###...###","##.....##","#.......#",".........",".........",".........","#.......#","##.....##","###...###"},
  {"##.....##","##.....##",".........",".........",".........",".........",".........","##.....##","##.....##"}, {".........",".........",".........","...###...","...###...","...###...",".........",".........","........."},
  {"........","........","........","#......#","##....##","#......#","........","........","........"}, {"........","........","........","........","........","...##...","...##...","...##..."},
  {"###.....","##......","#.......","........","........",".......#","......##",".....###"}, {"....#....","....#....",".........","#.......#","#.......#",".........","....#....","....#...."},
  {"........","........","..#..#..","..#..#..","..#..#..","..#..#..","........","........"}, {"####.....","####.....",".........",".........",".........",".........",".....####",".....####"}, {".........","...#.....","...#.....","...####..",".....#...",".....#...",".........","........."}};
vector<Fit> pattern(int C, int R) {                            // posts stand in patterns, so a board looks designed
  vector<Fit> v; auto put = [&](int x, int y) { if (x < 0 || y < 0 || x >= C || y >= R) return; for (auto &f : v) if (f.x == x && f.y == y) return; v.push_back({x,y,0}); }; auto four = [&](int x, int y) { put(x,y); put(C-1-x,y); put(x,R-1-y); put(C-1-x,R-1-y); }; int cx = C/2, cy = R/2;
  switch (irnd(0,11)) { case 0: four(0,0); break; case 1: four(2,2); break; case 2: put(cx,cy); if (C%2 == 0) put(cx-1,cy); break; case 3: put(1,cy); put(C-2,cy); break; case 4: put(cx,1); put(cx,R-2); break; case 5: four(0,0); put(cx,cy); break;
    case 6: { int x = irnd(1,C-2), y = irnd(1,R-2); put(x,y); put(C-1-x,R-1-y); break; } case 7: put(2,cy); put(C-3,cy); put(cx,2); put(cx,R-3); break; case 8: four(0,0); four(1,0); four(0,1); break; case 9: put(cx,cy); put(cx-1,cy); put(cx,cy-1); if (C%2) put(cx+1,cy), put(cx,cy+1); else put(cx-1,cy-1); break;
    case 10: put(0,cy); put(C-1,cy); put(cx,cy); break; default: { int x = irnd(1,C-3), y = irnd(1,R-3); put(x,y); put(C-1-x,y); put(irnd(1,C-2),R-2); } }
  return v;
}
bool layout(int n, const Plan &want, Level &L) {
  L = Level(); L.n = n; L.C = want.C; L.R = want.R; const int C = L.C, R = L.R; vector<int> palette = {RED,BLUE,YELLOW,GREEN,PURPLE}; shuffle_(palette); palette.resize(want.colors);
  if (want.has(POSTS)) { vector<const vector<string>*> cuts; for (auto &c : CUTS) if ((int)c.size() == R && (int)c[0].size() == C) cuts.push_back(&c);
    if (n > 250 && !cuts.empty() && rnd() < .55) { auto &c = *pick(cuts); for (int y = 0; y < R; y++) for (int x = 0; x < C; x++) if (c[y][x] == '#') L.posts.push_back({x,y,0}); } else L.posts = pattern(C,R); }
  L.goal = min(29, (int)round(want.count*(C*R-(double)L.posts.size())/(C*R)));
  auto open = [&](int x, int y) { return x >= 0 && y >= 0 && x < C && y < R && !(fittings(L) & bit(y*C+x)); }; auto away = [&](int x, int y, int least, const vector<Fit> &from) { for (auto &f : from) if (abs(f.x-x)+abs(f.y-y) < least) return false; return true; };
  if (want.has(PAINT)) for (int k = rnd() < .45 ? 2 : 1, t = 0; k > 0 && t < 60; t++) { int x = irnd(1,C-2), y = irnd(1,R-2); if (open(x,y) && away(x,y,4,L.pots)) { L.pots.push_back({x,y,palette[L.pots.size()]}); k--; } }
  if (want.has(RATCHET)) { int d = irnd(0,3), len = irnd(2,3), v = d < 2; for (int t = 0; t < 40; t++) { int x = irnd(1,v ? C-2 : C-1-len), y = irnd(1,v ? R-1-len : R-2); vector<Fit> f; bool ok = true; for (int k = 0; k < len; k++) { f.push_back({x+(v ? 0 : k), y+(v ? k : 0), d}); ok &= open(f.back().x,f.back().y); } if (ok) { L.rats = f; break; } }
    if (rnd() < .5) for (int t = 0; t < 30; t++) { int x = irnd(1,C-2), y = irnd(1,R-2); if (open(x,y) && away(x,y,3,L.rats)) { L.rats.push_back({x,y,irnd(0,3)}); break; } } }
  int barSide = -1, barStart = 0;
  if (want.has(BUTTON)) { barSide = irnd(0,3); int len = barSide < 2 ? R : C, deep = rnd() < .75 ? 0 : 1; barStart = irnd(0,len-2); for (int k = 0; k < 2; k++) { int v = barStart+k; L.bars.push_back(barSide == LEFT ? Fit{deep,v,0} : barSide == RIGHT ? Fit{C-1-deep,v,0} : barSide == UP ? Fit{v,deep,0} : Fit{v,R-1-deep,0}); }
    for (int t = 0; t < 60; t++) { int x = irnd(0,C-1), y = irnd(0,R-1); if (open(x,y) && away(x,y,4,L.bars)) { L.button = {x,y,0}; break; } } if (L.button.x < 0) return false; }
  if (want.has(CRATE) || want.has(BIGCRATE)) { bool big = want.has(BIGCRATE); int w = big ? irnd(3,4) : irnd(2,3), h = big ? irnd(3,4) : irnd(2,3); for (int t = 0; t < 40; t++) { Crate c{irnd(0,C-w),irnd(0,R-h),w,h,big ? irnd(2,5) : irnd(1,3)}; if (!(rect(L,c) & fittings(L))) { L.cr.push_back(c); break; } } }
  vector<int> kinds = n <= 30 ? vector<int>{O,H2,V2,H3,V3,A,BB,CC,D,A,CC,H2,V2,H2,V2} : vector<int>{O,H2,V2,H3,V3,A,BB,CC,D,A,D,H2,V2,H2,V2,Q}; B used = fittings(L), box = L.cr.empty() ? 0 : rect(L,L.cr[0]); int cells = 0; double room = C*R-(int)L.posts.size();
  for (int t = 0; t < 3000 && (int)L.p.size() < L.goal; t++) { Piece p; p.shape = pick(kinds); p.x = irnd(0,C-SW[p.shape]); p.y = irnd(0,R-SH[p.shape]); p.color = pick(palette); B m = cellsOf(L,p); if ((m & used) || cells+(int)CELLS[p.shape].size() > room*want.fill) continue; if ((m & box) && (m & ~box)) continue; if (m & box) p.crate = 0; used |= m; cells += CELLS[p.shape].size(); L.p.push_back(p); }
  if (!L.cr.empty() && count_if(L.p.begin(), L.p.end(), [](auto &p) { return p.crate == 0; }) < 2) return false; if ((int)L.p.size() < 6) return false;
  auto some = [&](function<bool(const Piece&)> ok) -> Piece* { vector<Piece*> v; for (auto &p : L.p) if (p.plain() && ok(p)) v.push_back(&p); return v.empty() ? nullptr : pick(v); }; auto any = [](const Piece&) { return true; }; const int N = L.p.size();
  for (int m : want.mech) switch (m) {
    case ARROWS: for (int i = irnd(1,n > 100 ? 4 : 3); i; i--) if (auto p = some(any)) p->move = array<int,8>{1,2,1,2,3,4,5,6}[irnd(0,7)]; break;
    case ICE: for (int i = irnd(1,n > 100 ? 4 : n > 40 ? 3 : 2); i; i--) if (auto p = some(any)) p->thaw = irnd(1,min(n > 100 ? 7 : 4,N-3)); break;
    case SCREW: { for (int t = 0; t < 12; t++) { int c = pick(palette); vector<Piece*> v; for (auto &p : L.p) if (p.plain() && p.color == c) v.push_back(&p); if (v.size() < 2) continue; shuffle_(v); v[0]->driver = true; for (size_t k = 1; k < v.size() && k < (n > 100 ? 4u : 2u); k++) v[k]->screwed = true; break; } break; }
    case KEYS: for (int i = 1; i <= (n > 80 ? 2 : 1); i++) { auto a = some(any); if (!a) break; a->key = i; auto b = some(any); if (!b) { a->key = 0; break; } b->lock = i; } break;
    case SHELL: for (int i = irnd(1,n > 80 ? 3 : 2); i; i--) if (auto p = some(any)) do p->inner = pick(palette); while (p->inner == p->color); break;
    case DOLLS: for (int i = irnd(1,2); i; i--) if (auto p = some(any)) { do p->inner = pick(palette); while (p->inner == p->color); do p->core = pick(palette); while (p->core == p->inner); } break;
    case WRAP: for (int i = irnd(2,4); i; i--) if (auto p = some(any)) p->wrap = irnd(1,min(8,N-4)); break;
    case ORDER: { int k = irnd(3,n > 600 ? 6 : 4); for (int i = 1; i <= k; i++) { auto p = some(any); if (!p) break; p->order = i; } break; }
    case PAINT: for (int i = irnd(2,4); i; i--) if (auto p = some([](auto &p) { return CELLS[p.shape].size() < 4; })) { p->raw = true; p->color = WOOD; } break;
    case TURNS: for (int i = irnd(2,4); i; i--) if (auto p = some([](auto &p) { return p.shape != O && p.shape != Q; })) p->turns = true; break;
    case RAINBOWS: for (int i = irnd(1,2); i; i--) if (auto p = some(any)) p->color = RAINBOW; break;
    case TIED: for (int i = 1, k = irnd(1,2); i <= k; i++) { auto a = some([](auto &p) { return CELLS[p.shape].size() < 4; }); if (!a) break; auto b = some([&](auto &p) { return &p != a && p.color != a->color && CELLS[p.shape].size() < 4 && hypot(p.x-a->x,p.y-a->y) < 3.3; }); if (!b) continue; a->tied = b->tied = i; } break;
    case PADLOCK: if (auto p = some(any)) p->key = 1; break;
    default: break; }
  set<int> need; for (auto &p : L.p) { if (p.color < WOOD) need.insert(p.color); if (p.inner >= 0) need.insert(p.inner); if (p.core >= 0) need.insert(p.core); } for (auto &f : L.pots) need.insert(f.v); vector<int> colors(need.begin(), need.end()); shuffle_(colors);
  vector<pair<int,int>> jobs; if (want.has(SWAP) && colors.size() > 2) { int pairs = colors.size() > 3 && n > 600 && rnd() < .4 ? 2 : 1; for (int k = 0; k < pairs; k++) { int a = colors.back(); colors.pop_back(); int b = colors.back(); colors.pop_back(); jobs.push_back({a,b}); } } for (int c : colors) jobs.push_back({c,-1});
  set<int> wall; bool barred = barSide < 0;
  for (auto [c,s] : jobs) { bool placed = false; for (int t = 0; t < 70 && !placed; t++) { Gate g; g.color = c; g.swap = s; g.side = irnd(0,3); g.span = max(needed(L,c,g.side), s >= 0 ? needed(L,s,g.side) : 0); int len = g.side < 2 ? R : C; g.start = irnd(0,len-g.span); bool here = false;
      if (!barred && t < 8) { g.side = barSide; g.span = max(needed(L,c,g.side), s >= 0 ? needed(L,s,g.side) : 0); if (g.span <= 2) { g.start = barStart; here = true; } else continue; }
      bool ok = true; for (int k = 0; k < g.span; k++) ok &= !wall.count(g.side*16+g.start+k); if (!ok) continue; if (t < 60) for (auto &p : L.p) if (p.crate < 0 && beside(L,p,g)) { ok = false; break; } if (!ok) continue; for (int k = 0; k < g.span; k++) wall.insert(g.side*16+g.start+k);
      if (here) { barred = true; L.barGate = L.g.size(); if (g.span == 1) L.bars.resize(1); } L.g.push_back(g); placed = true; } if (!placed) return false; }
  if (!barred) return false;
  if (want.has(SHUTTER)) { vector<Gate*> v; for (auto &g : L.g) v.push_back(&g); shuffle_(v); for (int k = 0; k < (n < 20 || rnd() < .6 ? 1 : 2) && k < (int)v.size()-1; k++) v[k]->opens = irnd(2,max(3,(int)round(N*.4))); }
  if (want.has(PADLOCK)) { vector<Gate*> v; int kc = -1; for (auto &p : L.p) if (p.key) kc = p.color; for (auto &g : L.g) if (!g.opens && !g.has(kc)) v.push_back(&g); if (v.empty() || kc < 0) return false; pick(v)->lock = 1; }
  L.dark = want.has(DARK); L.misty = want.has(MISTY); return sound(L);
}
bool mutate(const Level &from, Level &L) {
  L = from; for (int k = irnd(1,2); k; k--) { double u = rnd(); vector<Piece*> loose; for (auto &p : L.p) if (p.crate < 0) loose.push_back(&p); if (loose.empty()) return false;
    if (u < .3) { size_t i = rnd()*L.g.size(); if ((int)i == L.barGate) continue; auto &g = L.g[i]; g.side = irnd(0,3); g.start = irnd(0,(g.side < 2 ? L.R : L.C)-1); }
    else if (u < .68) { auto p = pick(loose); p->x = irnd(0,L.C-SW[p->shape]); p->y = irnd(0,L.R-SH[p->shape]); }
    else if (u < .8) { auto p = pick(loose), q = pick(loose); if (p->inner < 0 && q->inner < 0 && !p->raw && !q->raw && p->color < WOOD && q->color < WOOD && !p->driver && !q->driver && !p->screwed && !q->screwed) swap(p->color,q->color); }
    else if (u < .9) { auto p = pick(loose); if (p->plain()) p->shape = irnd(O,D); }
    else if (u < .95 && !L.rats.empty()) { auto &f = pick(L.rats); f.v = irnd(0,3); }
    else { auto p = pick(loose), q = pick(loose); if (p != q) { swap(p->thaw,q->thaw); swap(p->wrap,q->wrap); swap(p->move,q->move); if (p->raw || q->raw || p->tied || q->tied || p->turns || q->turns || p->inner >= 0 || q->inner >= 0 || p->lock || q->lock || p->key || q->key) return false; } } }
  return resize(L) && sound(L);
}
struct Best { Level L; Result r; double score = -1e9, shift = 0; };
bool judge(const Level &L, const Plan &want, double ms, Best &out, double floor) {
  Solver s(L); Result r = s.drags(ms, floor, 400000); if (!r.found) return false; int shift = r.bound-r.least, over = r.len-r.bound, N = L.p.size(); double e = -6*max(0.,want.shift-shift) - 4*max(0.,shift-want.shift-1) - 3*max(0,L.goal-N) - over*.6 - 6.*r.gift/N;
  if (want.has(TURNS)) { bool t = false; for (auto &d : r.drags) t |= d.kind == 3; if (!t) e -= 4; } out = {L,r,e,(double)shift}; return true;
}
string json(const Level &L, const Result &r, const Plan &want) {
  Level M = L; Solver s(M); vector<int> legs; string moves = s.replay(r.drags, legs); const int N = L.p.size(), len = r.drags.size(); vector<int> when(N,0); for (int k = 0; k < len; k++) if (r.drags[k].kind == 1) when[r.drags[k].i] = k+1;
  auto late = [&](double a, double b) -> Piece* { vector<Piece*> v; for (int i = 0; i < N; i++) if (M.p[i].plain() && !M.p[i].alarm && !M.p[i].bonus && !M.p[i].gold && when[i] >= a*len && when[i] <= b*len) v.push_back(&M.p[i]); return v.empty() ? nullptr : pick(v); };
  if (want.has(ALARM)) for (int k = irnd(1,2); k; k--) if (auto p = late(.25,.75)) { int d = when[p-&M.p[0]]; p->alarm = d + max(4,(int)ceil(d*.5)); } if (want.has(BONUS)) for (int k = irnd(1,3); k; k--) if (auto p = late(.15,.8)) p->bonus = irnd(1,2)*5; if (want.has(GOLD)) for (int k = irnd(1,2); k; k--) if (auto p = late(.2,.85)) p->gold = true;
  ostringstream o; char id[24]; snprintf(id, sizeof id, "level-%03d", L.n); o << "{\"level\":{\"schemaVersion\":1,\"id\":\"" << id << "\",\"world\":\"world-" << (L.n-1)/50+1 << "\",\"number\":" << L.n << ",\"columns\":" << L.C << ",\"rows\":" << L.R << ",\"pieces\":[";
  for (int i = 0; i < N; i++) { auto &p = M.p[i]; o << (i ? "," : "") << "{\"id\":\"p" << i+1 << "\",\"shape\":\"" << SHAPE[p.shape] << "\",\"color\":\"" << COLOR[p.color] << "\",\"column\":" << p.x << ",\"row\":" << p.y; auto num = [&](const char *k, int v) { if (v) o << ",\"" << k << "\":" << v; };
    if (p.move) o << ",\"movement\":\"" << MOVE[p.move] << "\""; num("thaw",p.crate >= 0 ? 0 : p.thaw); num("wrap",p.wrap); num("order",p.order); num("alarm",p.alarm); num("bonus",p.bonus); if (p.key) o << ",\"keyId\":\"k" << p.key << "\""; if (p.lock) o << ",\"lockId\":\"k" << p.lock << "\""; if (p.crate >= 0) o << ",\"crate\":\"box\"";
    if (p.screwed) o << ",\"screwed\":true"; if (p.driver) o << ",\"driver\":true"; if (p.turns) o << ",\"turns\":true"; if (p.raw) o << ",\"raw\":true"; if (p.gold) o << ",\"gold\":true"; if (p.inner >= 0) o << ",\"inner\":\"" << COLOR[p.inner] << "\""; if (p.core >= 0) o << ",\"core\":\"" << COLOR[p.core] << "\""; if (p.tied) o << ",\"tied\":\"r" << p.tied << "\""; o << "}"; }
  o << "],\"gates\":["; for (size_t i = 0; i < L.g.size(); i++) { auto &g = L.g[i]; o << (i ? "," : "") << "{\"id\":\"g-" << COLOR[g.color] << "\",\"side\":\"" << SIDE[g.side] << "\",\"start\":" << g.start << ",\"span\":" << g.span << ",\"color\":\"" << COLOR[g.color] << "\""; if (g.swap >= 0) o << ",\"swap\":\"" << COLOR[g.swap] << "\""; if (g.opens) o << ",\"opens\":" << g.opens; if (g.lock) o << ",\"lockId\":\"k" << g.lock << "\""; o << "}"; } o << "]";
  auto spots = [&](const char *k, const vector<Fit> &v) { if (v.empty()) return; o << ",\"" << k << "\":["; for (size_t i = 0; i < v.size(); i++) o << (i ? "," : "") << "[" << v[i].x << "," << v[i].y << "]"; o << "]"; };
  if (!L.cr.empty()) { auto &c = L.cr[0]; o << ",\"crates\":[{\"id\":\"box\",\"column\":" << c.x << ",\"row\":" << c.y << ",\"width\":" << c.w << ",\"height\":" << c.h << ",\"open\":" << c.open << "}]"; } spots("posts",L.posts); spots("barriers",L.bars);
  if (L.button.x >= 0) o << ",\"button\":{\"column\":" << L.button.x << ",\"row\":" << L.button.y << "}"; if (!L.pots.empty()) { o << ",\"pots\":["; for (size_t i = 0; i < L.pots.size(); i++) o << (i ? "," : "") << "{\"column\":" << L.pots[i].x << ",\"row\":" << L.pots[i].y << ",\"color\":\"" << COLOR[L.pots[i].v] << "\"}"; o << "]"; }
  if (!L.rats.empty()) { o << ",\"ratchets\":["; for (size_t i = 0; i < L.rats.size(); i++) o << (i ? "," : "") << "{\"column\":" << L.rats[i].x << ",\"row\":" << L.rats[i].y << ",\"way\":\"" << WAY[L.rats[i].v] << "\"}"; o << "]"; } if (L.dark) o << ",\"dark\":true"; if (L.misty) o << ",\"misty\":true";
  o << "},\"replay\":{\"schemaVersion\":1,\"levelId\":\"" << id << "\",\"moves\":[" << moves << "]},\"drags\":["; for (size_t i = 0; i < legs.size(); i++) o << (i ? "," : "") << legs[i]; const char *intro = nullptr; for (int m = 0; m < MECHS; m++) if (FIRST[m] == L.n) intro = NAME[m];
  o << "],\"par\":" << legs.size() << ",\"proven\":" << (r.proven ? "true" : "false") << ",\"shift\":" << (int)r.drags.size()-r.least << ",\"intro\":"; if (intro) o << "\"" << intro << "\""; else o << "null"; o << "}\n"; return o.str();
}
int main(int argc, char **argv) {
  int a = atoi(argv[1]), b = atoi(argv[2]), by = atoi(argv[3]); string dir = argv[4]; double budget = argc > 5 ? atof(argv[5]) : 10; u64 salt = argc > 6 ? atoll(argv[6]) : 0;
  const double base = budget; for (int n = a; n <= b; n += by) { if (n <= 100 && n%10) continue; budget = base*(n%50 == 0 ? 6 : n%10 == 0 ? 2.5 : 1);
    { char c[300]; snprintf(c, sizeof c, "%s/%03d.taken", dir.c_str(), n); FILE *f = fopen(c, "wx"); if (!f) continue; fclose(f); }   /* several can share one folder */ rs = 777u + n*1000003ull + salt*7919ull; for (int i = 0; i < 4; i++) rnd(); Plan want = plan(n); const double t0 = cpu(); auto spent = [&] { return cpu()-t0; }; Best best; long seen = 0, solved = 0;
    for (double ms = argc > 7 ? atof(argv[7]) : 40; spent() < budget || (best.score < -1e8 && spent() < budget*4);) { Level L; bool fresh = best.score < -1e8 || rnd() < .10; if (!(fresh ? layout(n,want,L) : mutate(best.L,L))) continue; seen++; Best c; if (!judge(L,want,ms,c,best.score < -1e8 ? 0 : min(want.shift,best.shift+(rnd() < .7 ? .5 : 0)))) continue; solved++; if (c.score >= best.score) best = c; if (best.score > -1.2) break; }
    if (best.score < -1e8) { printf("%d FAILED\n", n); fflush(stdout); continue; } Solver s(best.L); Result fin = s.drags(1500, 0, 3000000); if (!fin.found || fin.len > best.r.len) fin = best.r;
    char f[300]; snprintf(f, sizeof f, "%s/%03d.json", dir.c_str(), n); ofstream(f) << json(best.L, fin, want); string ms; for (int m : want.mech) ms += string(" ")+NAME[m];
    printf("%d %dx%d blocks %d/%d aside %d/%.1f drags %d gift %d %s tried %ld solved %ld %.1fs%s\n", n, want.C, want.R, (int)best.L.p.size(), best.L.goal, fin.len-fin.least, want.shift, fin.len, fin.gift, fin.proven ? "proven" : "", seen, solved, spent(), ms.c_str()); fflush(stdout); }
}
