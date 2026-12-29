"""Takes the sounds out of the game's packs, and puts changed ones back.

  clips.py list [text]            names, speakers and words, optionally only those containing the text
  clips.py unpack [folder]        writes every sound as its own mp3, sorted by pack (default: work/clips)
  clips.py replace NAME FILE NOTE puts a new recording in place of NAME. NOTE says where it came from.

  clips.py add PACK NAME SPEAKER WORDS FILE NOTE
                                  puts a new spoken line at the end of a pack, for good

A pack is several complete mp3s joined together, and site/data.js says where each one starts. replace rewrites
the pack, the index and the rights register, so rights/check_release.py keeps passing."""
import sys, os, json, re, csv, hashlib, subprocess
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = os.path.join(ROOT, 'site')
DATA = os.path.join(SITE, 'data.js')
MARK = '\n// ---- positions after replacing sounds with tools/clips.py\n'

def read():
    js = "const vm=require('vm'),fs=require('fs'),x={};vm.createContext(x);vm.runInContext(fs.readFileSync(process.argv[1],'utf8'),x);console.log(JSON.stringify({index:x.PB.index,lines:x.PB.lines}))"
    d = json.loads(subprocess.check_output(['node', '-e', js, DATA]))
    return d['index'], d['lines']

def pack(name): return os.path.join(SITE, 'audio', name + '.mp3')

def show(text=''):
    index, lines = read()
    for p, sounds in index.items():
        for n in sounds:
            row = f"{p:11} {n:20} {' | '.join(map(str, lines.get(n, ['(sound)'])))}"
            if text.lower() in row.lower(): print(row)

def unpack(folder=os.path.join(ROOT, 'work', 'clips')):
    index, _ = read(); count = 0
    for p, sounds in index.items():
        os.makedirs(os.path.join(folder, p), exist_ok=True); b = open(pack(p), 'rb').read()
        for n, (start, size) in sounds.items():
            open(os.path.join(folder, p, n + '.mp3'), 'wb').write(b[start:start + size]); count += 1
    print(count, 'sounds in', folder)

def add(p, name, speaker, words, source, note):
    index, lines = read()
    if name in lines or any(name in s for s in index.values()): sys.exit(f'{name} is there already. Use replace.')
    if p not in index: sys.exit(f'No pack is called {p}.')
    s = open(DATA).read(); a, b = s.split(MARK); index[p][name] = [os.path.getsize(pack(p)), 0]
    open(DATA, 'w').write(a.rstrip('\n') + '\nPB.lines.' + name + ' = ' + json.dumps([speaker, words]) + ';\n' + MARK + 'PB.index = ' + json.dumps(index) + ';\n' + b.split('\n', 1)[1])
    reg = os.path.join(SITE, 'rights', 'release-asset-register'); r = json.load(open(reg + '.json')); r[name] = {'id': name}
    json.dump(r, open(reg + '.json', 'w'), indent=1); open(reg + '.csv', 'a').write(f'{name},audio/{p}.mp3,0,0,,,\n')
    replace(name, source, note)

def replace(name, source, note):
    index, lines = read()
    p = next((p for p, s in index.items() if name in s), None)
    if not p: sys.exit(f'No sound is called {name}. Try: clips.py list')
    shape = ['-ac', '1', '-ar', '24000', '-b:a', '40k'] if name in lines else ['-b:a', '80k'] if name[:2] in ('u_', 'a_', 'c_') else ['-ac', '1', '-b:a', '64k']
    # Through a file, because ffmpeg goes back to fill in the length header and cannot do that in a pipe.
    tmp = pack(p) + '.new'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', source, *shape, '-write_xing', '1', '-id3v2_version', '0', '-map_metadata', '-1', '-f', 'mp3', tmp], check=True)
    new = open(tmp, 'rb').read(); os.remove(tmp)
    old = open(pack(p), 'rb').read(); out = b''; place = {}
    for n, (start, size) in index[p].items():
        b = new if n == name else old[start:start + size]; place[n] = [len(out), len(b)]; out += b
    open(pack(p), 'wb').write(out); index[p] = place
    # Only this tool's own line changes. What pack_reader.py wrote after it has to stay, and its own index with it.
    s = open(DATA).read(); line = 'PB.index = ' + json.dumps(index) + ';\n'
    if MARK in s: a, b = s.split(MARK); s = a + MARK + line + b.split('\n', 1)[1]
    else: s = s.rstrip('\n') + '\n' + MARK + line
    if 'reader' in index: s = re.sub(r'\nPB\.index\.reader = .*', lambda _: '\nPB.index.reader = ' + json.dumps(index['reader']) + ';', s)
    open(DATA, 'w').write(s)
    reg = os.path.join(SITE, 'rights', 'release-asset-register')
    r = json.load(open(reg + '.json')); sha = hashlib.sha256(new).hexdigest()
    r[name] = {'id': name, 'class': note, 'pack': f'audio/{p}.mp3'}
    if name in lines: r[name].update(role=lines[name][0], text=lines[name][1])
    for n, (start, size) in place.items(): r[n].update(offset=start, bytes=size)
    r[name]['sha256'] = sha; json.dump(r, open(reg + '.json', 'w'), indent=1)
    rows = list(csv.reader(open(reg + '.csv')))
    for row in rows:
        if row and row[0] in place: row[2:4] = place[row[0]]
        if row and row[0] == name: row[4], row[5], row[6:] = sha, note, ['']
    csv.writer(open(reg + '.csv', 'w'), lineterminator='\n').writerows(rows)
    print(f'{name} replaced in {p}.mp3 ({len(new)} bytes). Now run: python3 rights/check_release.py')

if __name__ == '__main__':
    cmd, *rest = sys.argv[1:] or ['help']
    run = {'list': show, 'unpack': unpack, 'replace': replace, 'add': add}.get(cmd)
    if not run or (cmd == 'replace' and len(rest) != 3) or (cmd == 'add' and len(rest) != 6): sys.exit(__doc__)
    run(*rest)
