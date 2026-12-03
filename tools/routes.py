"""Dump every route through a scenario using tools/check.py's own step() and timing().
Usage: python3 tools/routes.py data/maya.json > out.json
Each route lists, per beat: choice index, interest, spark beat, open, timing class, opened, expired.
test/engine.test.js compares the JS engine against this beat by beat."""
import io, json, sys, contextlib, os
path = sys.argv[1]
src = open(os.path.join(os.path.dirname(__file__), 'check.py')).read()
ns = {}
sys.argv = ['check.py', path]
with contextlib.redirect_stdout(io.StringIO()):
    exec(compile(src, 'check.py', 'exec'), ns)   # runs check.py once (its summary is discarded)
M, step, timing = ns['M'], ns['step'], ns['timing']
out = []
def go(k, s, route, rows):
    for ci, c in enumerate(M['beats'][k]['choices']):
        s2, op = step(s, k, c)
        i, spk, st, cr, g, ms, tags, opened, expired = s2
        row = [ci, i, spk, op, timing(s2, k, op), opened, expired, st, cr, g, ms]
        if k + 1 < len(M['beats']): go(k + 1, s2, route + [ci], rows + [row])
        else: out.append(rows + [row])
go(0, (M['start'], None, 0, 0, 0, 0, frozenset(), None, None), [], [])
json.dump(out, sys.stdout, separators=(',', ':'))
