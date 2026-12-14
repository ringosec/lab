# Program step before the model: for a path-traversal finding, is there a root containment check
# in the +-40 lines around the sink? Text only; untrusted code is never executed.
# CAUTION: the patterns were tuned on the seed-7/11 labels this script scores against, so its
# 35/39 real kept and 16/17 false dropped need a held-out seed before anyone quotes them.
# Held-out (2026-12-13, 399 unseen npm MCP servers, 35 findings in 16 packages, frontier labels blind to
# the model): program+7B kept 24/28 real and dropped 5/7 false, precision 0.80 -> 0.92. Small n, and
# one package gave 14 of the 17 real path-traversal findings; quote it as "holds on one held-out seed".
# ponytail: regex over a window, an AST dataflow check is the upgrade once this proves useful.
import json, os, re, sys
GUARD = re.compile(r"\.startsWith\(\s*\w*(root|base|dir|allowed)\w*|path\.relative\([^)]*\)[\s\S]{0,80}['\"]\.\.['\"]|isPathInside|isWithin|containsPath", re.I)
# A name checked against a strict allowlist regex cannot carry "../".
SAFE_NAME = re.compile(r"\^\[\\w-\]\+\$")
# A central allowed-directories guard that wraps every tool, anywhere in the file.
CENTRAL = re.compile(r"ALLOWED_DIRS|allowedDirs|allowed_dirs|allowedRoots")
def guarded(path, line, r=40):
    src = open(path, errors="replace").read(); L = src.split("\n")
    win = "\n".join(L[max(0, line - 1 - r):line + r])
    return bool(GUARD.search(win) or SAFE_NAME.search(win) or (CENTRAL.search(src) and ".startsWith(" in src))
if __name__ == "__main__":
    R = json.load(open(sys.argv[1]))["findings"]
    V = {(x["pkg"], x["file"], x["line"]): x["dir"] for s in (7, 11) for x in json.load(open(f"data/verdicts-seed{s}.json"))}
    for r in R:
        if r["rule"] == "no-path-traversal-in-tool":
            g = guarded(os.path.join(V[(r["pkg"], r["file"], r["line"])], r["file"]), r["line"])
            r["final"] = "reject" if g else "keep"; r["by"] = "program"
        else:
            r["final"] = r["model"]; r["by"] = "model"
    for s in (7, 11):
        rs = [r for r in R if r["seed"] == s]; tp = [r for r in rs if r["label"] == "tp"]; neg = [r for r in rs if r["label"] != "tp"]
        kept = [r for r in rs if r["final"] == "keep"]
        print(s, f"real kept {sum(r['final']=='keep' for r in tp)}/{len(tp)}", f"false dropped {sum(r['final']=='reject' for r in neg)}/{len(neg)}",
              f"precision {sum(r['label']=='tp' for r in kept)/len(kept):.2f}")
    for r in R:
        if (r["label"] == "tp") != (r["final"] == "keep"): print(" miss", r["seed"], r["pkg"], r["line"], r["rule"], r["label"], r["by"])
