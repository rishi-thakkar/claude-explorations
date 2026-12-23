// Random equilateral loops: how often are they knotted?
// Each loop: n/2 random unit sticks plus their opposites, shuffled (closes by itself), then 3n crankshaft moves.
// Knot tests on a random projection: the determinant |Alexander(-1)| and Alexander(5), both mod a 32-bit prime.
// A loop counts as unknotted when det = 1 and Alexander(5) = +-5^k. Trefoil: det 3, Alexander(5) = +-21*5^k.
// Figure-eight: det 5, Alexander(5) = +-11*5^k. Knots with Alexander polynomial 1 are missed.
// Build: gcc -O2 -o /tmp/knots tools/knots.c -lm   Run: /tmp/knots > tools/knots-results.json
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#include <stdint.h>

typedef uint64_t u64;
static const u64 P = 4294967291ULL;
static u64 st = 0x9E3779B97F4A7C15ULL;
static u64 nx(void){ u64 z = (st += 0x9E3779B97F4A7C15ULL); z = (z ^ (z >> 30)) * 0xBF58476D1CE4E5B9ULL; z = (z ^ (z >> 27)) * 0x94D049BB133111EBULL; return z ^ (z >> 31); }
static double ur(void){ return (nx() >> 11) * (1.0 / 9007199254740992.0); }
static u64 mulm(u64 a, u64 b){ return (u64)(((unsigned __int128)a * b) % P); }
static u64 powm(u64 a, u64 e){ u64 r = 1; while (e){ if (e & 1) r = mulm(r, a); a = mulm(a, a); e >>= 1; } return r; }
static u64 tom(long v){ long r = v % (long)P; if (r < 0) r += P; return (u64)r; }

static void runit(double *v){ double z = 2*ur()-1, ph = 2*M_PI*ur(), s = sqrt(1-z*z); v[0]=s*cos(ph); v[1]=s*sin(ph); v[2]=z; }

static int NV; static double *X;   // vertices X[3*i..]
static void make_loop(int n){
  double *d = malloc(sizeof(double)*3*n);
  for (int i = 0; i < n/2; i++){ runit(d+6*i); for (int k=0;k<3;k++) d[6*i+3+k] = -d[6*i+k]; }
  for (int i = n-1; i > 0; i--){ int j = nx() % (i+1); for (int k=0;k<3;k++){ double t=d[3*i+k]; d[3*i+k]=d[3*j+k]; d[3*j+k]=t; } }
  NV = n; X = realloc(X, sizeof(double)*3*n);
  X[0]=X[1]=X[2]=0; for (int i = 1; i < n; i++) for (int k=0;k<3;k++) X[3*i+k] = X[3*(i-1)+k] + d[3*(i-1)+k];
  free(d);
}
static void crank(void){
  int n = NV, i = nx() % n, len = 2 + nx() % (n - 3), j = (i + len) % n;   // rotate vertices strictly between i and j
  double a[3], *pi = X+3*i, *pj = X+3*j; double L = 0;
  for (int k=0;k<3;k++){ a[k] = pj[k]-pi[k]; L += a[k]*a[k]; } L = sqrt(L); if (L < 1e-9) return;
  for (int k=0;k<3;k++) a[k] /= L;
  double th = 2*M_PI*ur(), c = cos(th), s = sin(th);
  for (int m = (i+1)%n; m != j; m = (m+1)%n){
    double v[3], *x = X+3*m; for (int k=0;k<3;k++) v[k] = x[k]-pi[k];
    double dot = a[0]*v[0]+a[1]*v[1]+a[2]*v[2];
    double cr[3] = { a[1]*v[2]-a[2]*v[1], a[2]*v[0]-a[0]*v[2], a[0]*v[1]-a[1]*v[0] };
    for (int k=0;k<3;k++) x[k] = pi[k] + v[k]*c + cr[k]*s + a[k]*dot*(1-c);
  }
}

typedef struct { double opos, upos; int sign; } Cross;
static int cmpd(const void *a, const void *b){ double x=*(const double*)a, y=*(const double*)b; return x<y?-1:x>y; }

// det of (m-1)x(m-1) minor mod P, matrix row-major m x m
static u64 detm(u64 *A, int m){
  int n = m - 1; u64 det = 1;
  for (int c = 0; c < n; c++){
    int piv = -1; for (int r = c; r < n; r++) if (A[r*m+c]) { piv = r; break; }
    if (piv < 0) return 0;
    if (piv != c){ for (int k=0;k<n;k++){ u64 t=A[c*m+k]; A[c*m+k]=A[piv*m+k]; A[piv*m+k]=t; } det = (P - det) % P; }
    det = mulm(det, A[c*m+c]); u64 inv = powm(A[c*m+c], P-2);
    for (int r = c+1; r < n; r++) if (A[r*m+c]){
      u64 f = mulm(A[r*m+c], inv);
      for (int k = c; k < n; k++) A[r*m+k] = (A[r*m+k] + P - mulm(f, A[c*m+k])) % P;
    }
  }
  return det;
}

static int CONV = 1;
// returns crossings count; fills d1 = det at t=-1, d5 = det at t=5 (mod P)
static int invariants(u64 *d1, u64 *d5){
  int n = NV; double ax[3], bx[3], cz[3]; runit(cz);
  double tmp[3] = {1,0,0}; if (fabs(cz[0]) > 0.9) { tmp[0]=0; tmp[1]=1; }
  ax[0]=cz[1]*tmp[2]-cz[2]*tmp[1]; ax[1]=cz[2]*tmp[0]-cz[0]*tmp[2]; ax[2]=cz[0]*tmp[1]-cz[1]*tmp[0];
  double l = sqrt(ax[0]*ax[0]+ax[1]*ax[1]+ax[2]*ax[2]); for (int k=0;k<3;k++) ax[k]/=l;
  bx[0]=cz[1]*ax[2]-cz[2]*ax[1]; bx[1]=cz[2]*ax[0]-cz[0]*ax[2]; bx[2]=cz[0]*ax[1]-cz[1]*ax[0];
  double *px = malloc(sizeof(double)*n), *py = malloc(sizeof(double)*n), *pz = malloc(sizeof(double)*n);
  for (int i=0;i<n;i++){ double *x=X+3*i; px[i]=x[0]*ax[0]+x[1]*ax[1]+x[2]*ax[2]; py[i]=x[0]*bx[0]+x[1]*bx[1]+x[2]*bx[2]; pz[i]=x[0]*cz[0]+x[1]*cz[1]+x[2]*cz[2]; }
  int cap = 1024, nc = 0; Cross *C = malloc(sizeof(Cross)*cap);
  for (int i = 0; i < n; i++){
    int i2 = (i+1)%n; double x1=px[i], y1=py[i], dx1=px[i2]-x1, dy1=py[i2]-y1;
    for (int j = i+2; j < n; j++){
      if (i == 0 && j == n-1) continue;
      int j2 = (j+1)%n; double x2=px[j], y2=py[j], dx2=px[j2]-x2, dy2=py[j2]-y2;
      double den = dx1*dy2 - dy1*dx2; if (fabs(den) < 1e-14) continue;
      double s = ((x2-x1)*dy2 - (y2-y1)*dx2) / den, t = ((x2-x1)*dy1 - (y2-y1)*dx1) / den;
      if (s <= 0 || s >= 1 || t <= 0 || t >= 1) continue;
      double zi = pz[i] + s*(pz[i2]-pz[i]), zj = pz[j] + t*(pz[j2]-pz[j]);
      if (nc == cap){ cap *= 2; C = realloc(C, sizeof(Cross)*cap); }
      double cr = dx1*dy2 - dy1*dx2;   // edge i direction x edge j direction
      if (zi > zj){ C[nc].opos = i+s; C[nc].upos = j+t; C[nc].sign = cr > 0 ? 1 : -1; }
      else        { C[nc].opos = j+t; C[nc].upos = i+s; C[nc].sign = cr > 0 ? -1 : 1; }
      nc++;
    }
  }
  free(px); free(py); free(pz);
  if (nc == 0){ *d1 = 1; *d5 = 1; free(C); return 0; }
  // arcs: arc k runs from under-point k to under-point k+1 (sorted along the loop)
  double *U = malloc(sizeof(double)*nc); for (int k=0;k<nc;k++) U[k] = C[k].upos; qsort(U, nc, sizeof(double), cmpd);
  u64 *A1 = calloc((size_t)nc*nc, sizeof(u64)), *A5 = calloc((size_t)nc*nc, sizeof(u64));
  for (int k = 0; k < nc; k++){
    // index of this under point
    int lo = 0, hi = nc-1; while (lo < hi){ int mid=(lo+hi)/2; if (U[mid] < C[k].upos) lo = mid+1; else hi = mid; }
    int out = lo, in = (lo - 1 + nc) % nc;
    lo = 0; hi = nc; while (lo < hi){ int mid=(lo+hi)/2; if (U[mid] < C[k].opos) lo = mid+1; else hi = mid; }
    int ov = (lo - 1 + nc) % nc;
    long t1 = -1, t5 = 5; int tin, tout;
    int s = C[k].sign * CONV; tin = s > 0 ? in : out; tout = s > 0 ? out : in;
    A1[k*nc+ov] = (A1[k*nc+ov] + tom(1 - t1)) % P; A1[k*nc+tin] = (A1[k*nc+tin] + tom(t1)) % P; A1[k*nc+tout] = (A1[k*nc+tout] + tom(-1)) % P;
    A5[k*nc+ov] = (A5[k*nc+ov] + tom(1 - t5)) % P; A5[k*nc+tin] = (A5[k*nc+tin] + tom(t5)) % P; A5[k*nc+tout] = (A5[k*nc+tout] + tom(-1)) % P;
  }
  *d1 = detm(A1, nc); *d5 = detm(A5, nc);
  free(A1); free(A5); free(U); free(C); return nc;
}

// is v = +-c * 5^k mod P for |k| <= K ?
static int unitmul(u64 v, long c, int K){
  u64 cm = tom(c), cn = tom(-c), f = 1, i5 = powm(5, P-2), g = 1;
  for (int k = 0; k <= K; k++){
    if (v == mulm(cm, f) || v == mulm(cn, f) || v == mulm(cm, g) || v == mulm(cn, g)) return 1;
    f = mulm(f, 5); g = mulm(g, i5);
  }
  return 0;
}
static int classify(void){   // 0 unknot, 1 trefoil, 2 figure-eight, 3 other knot
  u64 d1, d5; int nc = invariants(&d1, &d5); int K = nc + 2;
  int det1 = (d1 == 1 || d1 == P-1), det3 = (d1 == 3 || d1 == P-3), det5 = (d1 == 5 || d1 == P-5);
  if (det1 && unitmul(d5, 1, K)) return 0;
  if (det3 && unitmul(d5, 21, K)) return 1;
  if (det5 && unitmul(d5, 11, K)) return 2;
  return 3;
}

static void param_knot(int kind, int m){
  NV = m; X = realloc(X, sizeof(double)*3*m);
  for (int i = 0; i < m; i++){
    double t = 2*M_PI*i/m, *x = X+3*i;
    if (kind == 0){ x[0]=cos(t); x[1]=sin(t); x[2]=0.01*sin(3*t); }
    else if (kind == 1){ x[0]=sin(t)+2*sin(2*t); x[1]=cos(t)-2*cos(2*t); x[2]=-sin(3*t); }
    else if (kind == 2){ x[0]=(2+cos(2*t))*cos(3*t); x[1]=(2+cos(2*t))*sin(3*t); x[2]=sin(4*t); }
    else { x[0]=(2+cos(5*t))*cos(2*t); x[1]=(2+cos(5*t))*sin(2*t); x[2]=sin(5*t); }   // torus knot T(2,5)
  }
}

int main(int argc, char **argv){
  // pick the crossing-sign convention that reproduces the trefoil, figure-eight and T(2,5) polynomials
  const char *names[4] = {"unknot","trefoil","figure-eight","torus(2,5)"};
  for (CONV = 1; CONV >= -1; CONV -= 2){
    int ok = 1;
    for (int kind = 0; kind < 4; kind++) for (int rep = 0; rep < 3; rep++){
      param_knot(kind, 120); u64 d1, d5; int nc = invariants(&d1, &d5);
      int good = kind==0 ? (d1==1||d1==P-1) && unitmul(d5,1,nc+2)
               : kind==1 ? (d1==3||d1==P-3) && unitmul(d5,21,nc+2)
               : kind==2 ? (d1==5||d1==P-5) && unitmul(d5,11,nc+2)
               : (d1==5||d1==P-5) && unitmul(d5,521,nc+2);
      if (!good) ok = 0;
    }
    if (ok) break;
  }
  if (CONV < -1){ fprintf(stderr, "no convention passed the drawn-knot checks\n"); return 1; }
  fprintf(stderr, "convention %d passed: %s, %s, %s, %s\n", CONV, names[0], names[1], names[2], names[3]);

  int ns[] = {20, 50, 100, 150, 200, 250, 300, 400, 500, 600, 800};
  int reps[] = {4000, 4000, 4000, 3000, 3000, 2000, 2000, 1500, 1000, 1000, 1000};
  int K = sizeof(ns)/sizeof(ns[0]);
  printf("{\"seed\":\"splitmix 0x9E3779B97F4A7C15\",\"moves_per_stick\":3,\"rows\":[\n");
  for (int a = 0; a < K; a++){
    int n = ns[a], cnt[4] = {0,0,0,0}, disagree = 0;
    for (int r = 0; r < reps[a]; r++){
      make_loop(n); for (int m = 0; m < 3*n; m++) crank();
      int c = classify(), c2 = classify();       // a second random view as a check
      if ((c == 0) != (c2 == 0)) disagree++;
      cnt[c]++;
    }
    printf("{\"n\":%d,\"loops\":%d,\"unknot\":%d,\"trefoil\":%d,\"fig8\":%d,\"other\":%d,\"view_disagree\":%d}%s\n",
      n, reps[a], cnt[0], cnt[1], cnt[2], cnt[3], disagree, a < K-1 ? "," : "");
    fprintf(stderr, "n=%d knotted %.1f%% trefoil %.1f%% fig8 %.1f%% disagree %d\n", n, 100.0*(reps[a]-cnt[0])/reps[a], 100.0*cnt[1]/reps[a], 100.0*cnt[2]/reps[a], disagree);
    fflush(stdout);
  }
  printf("]}\n");
  return 0;
}
