"""Writes the list that render.py speaks. usage: make-list.py game|online|reader"""
import sys,os,json
H=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,H); from cast import prompt
if sys.argv[1]=='online': from newlines import N as lines
elif sys.argv[1]=='reader': from readerlines import N as lines
else: from lines import L as lines
json.dump([dict(id=k,speaker=l[0],text=l[1],instruct=prompt(l[0],l[1])) for k,l in lines.items()],open(os.path.join(H,'lines.json'),'w'),indent=1); print(len(lines),'lines')
