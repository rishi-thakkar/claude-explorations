// Reiter's 2005 cellular snowflake model on a hexagonal grid, with per-cell noise on the top-up gamma.
// Cells hold s; s >= 1 is ice. Receptive = ice or touching ice. Receptive cells keep their value and add gamma;
// the rest diffuse: u' = u + alpha/2 * (mean of 6 neighbours - u), with receptive cells counted as 0 in that mean.
// Noise: each receptive cell's gamma is multiplied by (1 + sigma * N(0,1)) every step, independently.
// Arm match: share of ice cells that are still ice after a 60-degree turn, averaged over the 5 turns.
// Build: gcc -O2 -o /tmp/snow tools/snowflake.c -lm   Run: /tmp/snow 160 0.001 > tools/snowflake-results.json  (radius 160, dendrite gamma 0.001)
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <stdint.h>
#include <string.h>

static uint64_t st;
static uint64_t nx(void){ uint64_t z = (st += 0x9E3779B97F4A7C15ULL); z = (z ^ (z >> 30)) * 0xBF58476D1CE4E5B9ULL; z = (z ^ (z >> 27)) * 0x94D049BB133111EBULL; return z ^ (z >> 31); }
static double ur(void){ return ((nx() >> 11) + 0.5) * (1.0 / 9007199254740992.0); }
static double gauss(void){ return sqrt(-2*log(ur())) * cos(2*M_PI*ur()); }

static int R, N;            // hex radius, array side 2R+1, axial coords q,r in [-R,R]
#define ID(q,r) (((q)+R)*N + ((r)+R))
static int inside(int q, int r){ int s = -q-r; return abs(q) <= R && abs(r) <= R && abs(s) <= R; }
static const int DQ[6] = {1,1,0,-1,-1,0}, DR[6] = {0,-1,-1,0,1,1};

typedef struct { double fill, match; int steps; } Res;
static Res grow(double alpha, double beta, double gamma, double sigma, uint64_t seed, unsigned char **iceOut){
  st = seed;
  double *s = malloc(sizeof(double)*N*N), *u = malloc(sizeof(double)*N*N), *ns = malloc(sizeof(double)*N*N);
  unsigned char *rec = calloc(N*N, 1), *ice = calloc(N*N, 1);
  for (int i = 0; i < N*N; i++) s[i] = beta;
  s[ID(0,0)] = 1.0;
  int steps = 0, stopR = (int)(0.85 * R), reached = 0;
  while (!reached && steps < 200000){
    // receptive cells
    for (int q = -R; q <= R; q++) for (int r = -R; r <= R; r++){ if (!inside(q,r)) continue;
      int id = ID(q,r); int rc = s[id] >= 1;
      for (int k = 0; k < 6 && !rc; k++){ int a = q+DQ[k], b = r+DR[k]; if (inside(a,b) && s[ID(a,b)] >= 1) rc = 1; }
      rec[id] = rc; u[id] = rc ? 0 : s[id];
    }
    for (int q = -R; q <= R; q++) for (int r = -R; r <= R; r++){ if (!inside(q,r)) continue;
      int id = ID(q,r);
      double sum = 0; int edge = 0;
      for (int k = 0; k < 6; k++){ int a = q+DQ[k], b = r+DR[k]; if (inside(a,b)) sum += u[ID(a,b)]; else edge = 1; }
      if (edge){ ns[id] = beta; continue; }          // boundary keeps fresh vapour
      double up = u[id] + alpha/2 * (sum/6 - u[id]);
      double v = rec[id] ? s[id] + gamma * (1 + sigma * gauss()) : 0;
      ns[id] = up + v;
    }
    memcpy(s, ns, sizeof(double)*N*N); steps++;
    for (int q = -R; q <= R && !reached; q++) for (int r = -R; r <= R; r++){ if (!inside(q,r)) continue;
      int d = (abs(q)+abs(r)+abs(q+r))/2; if (d >= stopR && s[ID(q,r)] >= 1){ reached = 1; break; } }
  }
  long nice = 0, hexcells = 0, hits = 0; int rmax = 0;
  for (int q = -R; q <= R; q++) for (int r = -R; r <= R; r++){ if (!inside(q,r)) continue;
    ice[ID(q,r)] = s[ID(q,r)] >= 1; if (ice[ID(q,r)]){ nice++; int d = (abs(q)+abs(r)+abs(q+r))/2; if (d > rmax) rmax = d; } }
  for (int q = -R; q <= R; q++) for (int r = -R; r <= R; r++){ if (!inside(q,r) || !ice[ID(q,r)]) continue;
    int a = q, b = r;
    for (int t = 0; t < 5; t++){ int na = -b, nb = a + b; a = na; b = nb; if (ice[ID(a,b)]) hits++; }
  }
  for (int q = -rmax; q <= rmax; q++) for (int r = -rmax; r <= rmax; r++){ int d = (abs(q)+abs(r)+abs(q+r))/2; if (d <= rmax) hexcells++; }
  Res res = { (double)nice / hexcells, (double)hits / (5.0 * nice), steps };
  if (iceOut) *iceOut = ice; else free(ice);
  free(s); free(u); free(ns); free(rec);
  return res;
}

int main(int argc, char **argv){
  R = argc > 1 ? atoi(argv[1]) : 120; N = 2*R + 1;
  double gd = argc > 2 ? atof(argv[2]) : 0.0001;
  struct { const char *name; double a, b, g; } set[2] = { {"dendrite", 1.0, 0.40, gd}, {"plate", 1.0, 0.95, 0.01} };
  double sig[] = {0, 0.001, 0.003, 0.01, 0.03, 0.1, 0.3};
  int ns = sizeof(sig)/sizeof(sig[0]);
  printf("{\"radius\":%d,\"settings\":[\n", R);
  for (int k = 0; k < 2; k++){
    printf("{\"name\":\"%s\",\"alpha\":%g,\"beta\":%g,\"gamma\":%g,\"rows\":[", set[k].name, set[k].a, set[k].b, set[k].g);
    for (int i = 0; i < ns; i++){
      double m[3], f = 0; int stp = 0;
      for (int sd = 0; sd < 3; sd++){ Res r = grow(set[k].a, set[k].b, set[k].g, sig[i], 1000 + 17*sd + 101*i, NULL); m[sd] = r.match; f += r.fill/3; stp = r.steps; }
      printf("%s{\"sigma\":%g,\"match\":[%.4f,%.4f,%.4f],\"fill\":%.3f,\"steps\":%d}", i ? "," : "", sig[i], m[0], m[1], m[2], f, stp);
      fprintf(stderr, "%s sigma=%g match %.3f %.3f %.3f fill %.2f steps %d\n", set[k].name, sig[i], m[0], m[1], m[2], f, stp);
      fflush(stdout);
    }
    printf("]}%s\n", k ? "" : ",");
  }
  printf("]}\n");
  return 0;
}
