#!/usr/bin/env python3
# usage: rec.py app idx screen_type "text" ["question"] ["answer_type"] ["options"] ["answer_given"] ["notes"]
import sys, json, subprocess, os
a = sys.argv[1:]
keys = ["app","idx","screen_type","text","question","answer_type","options","answer_given","notes"]
row = dict(zip(keys, a + [""]*(len(keys)-len(a))))
row["idx"] = int(row["idx"])
row["phase"] = os.environ.get("PHASE", "onboarding")
subprocess.run([os.path.expanduser("~/period_study/scripts/save.sh"), row["app"], str(row["idx"])], check=True)
row["image"] = f"screens/{row['app']}_{row['idx']:03d}.jpg"
with open(os.path.expanduser("~/period_study/screens.jsonl"), "a") as f:
    f.write(json.dumps(row, ensure_ascii=False) + "\n")
