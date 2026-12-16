# usage: python3 overlap.py <skill dir> <scenarios dir>: five-word phrases the skill shares with each scenario source
import re,glob,sys
def ngrams(t,n=5):
    w=re.findall(r"[a-z0-9]+",t.lower()); return {" ".join(w[i:i+n]) for i in range(len(w)-n+1)}
S=ngrams("".join(open(f).read() for f in glob.glob(sys.argv[1]+"/**/*.md",recursive=True)))
for src in sorted(glob.glob(sys.argv[2]+"/*/source.md")):
    print(src.split('/')[-2], sorted(ngrams(open(src).read())&S))
