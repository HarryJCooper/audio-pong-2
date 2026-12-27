"""Who is speaking. Each voice is a written description for Qwen3-TTS VoiceDesign, as in episode 2.
men, sla, mum, n1 and n2 use episode 2's own words for its narrator, Slater, Mother and two guards."""
C={
'men':'A natural, warm, intimate British female radio narrator in her early thirties, calm, articulate, understated, no sing-song. Completely deadpan dry comedy.',
'sla':'An eccentric charismatic middle-aged British man, warm, rounded, slightly raspy voice, verbal agility and witty spontaneous delivery.',
'mum':'An uncanny older British woman, low soft intimate breathy voice, controlled and faintly menacing; understated, not cartoonish.',
'n1':'A flat almost mechanical British male guard voice with dry restrained humour; still human articulation.',
'n2':'A younger male British guard, clipped nasal voice, dry bureaucratic affect.',
'coa':'A gruff, fast-talking middle-aged Cockney British man, a boxing cornerman and sports coach, gravelly, warm, bossy and encouraging, close to the microphone.',
'cli':'An over-excited British male sports commentator in his sixties, plummy, breathless and very enthusiastic, old-fashioned television delivery.',
'pam':'A dry, unimpressed British female sports co-commentator in her fifties, light northern accent, quick deadpan wit.',
'col':'A tiny, panicky, very high-pitched squeaky British cartoon man, nervous and excitable, fast talking, comic and lovable.',
'rad':'A brisk, chirpy British female propaganda newsreader in her forties, crisp formal diction, falsely cheerful.',
'nan':'A very old, kind British grandmother, thin wavering warm voice, cheeky, cosy and a little wicked, unhurried.',
'ann':'A huge deep-voiced British male boxing ring announcer, booming, showy and dramatic, rolling and stretching the big words slightly.',
'far':'A big slow West Country English farmer in his fifties, broad rural Somerset accent, deep, earthy, grumpy and comic.',
'pad':'A soft, gentle, tired wooden puppet of a British man, middle-aged, low, slow and thoughtful, dry melancholy humour.',
'mau':'A loud, cheerful northern English cafe owner in her sixties, broad Yorkshire accent, husky, motherly and fiercely competitive.',
'don':'A Scottish male mechanic in his forties, broad Glaswegian accent, rough, fast, passionate and hot-headed, comic.',
'meg':'A gigantic, extremely posh old English gentleman, very deep rumbling voice, courteous, elegant and pompous, like a retired colonel.',
'sis':'A strict, whispery British nun in her sixties, thin sharp hushed voice, prim, disapproving and suddenly passionate.',
'dir':'A smooth, cold, smug British male company director in his fifties, low velvety voice, slow corporate politeness, quietly threatening.',
'emp':'A pompous, spoilt, theatrical British emperor, older male, grand nasal booming voice, petulant and ridiculous, easily offended.',
'esc':'The same pompous spoilt British emperor, older male, nasal theatrical voice, now terrified and shrieking in panic, high-pitched and comic.',
'gar':'A gruff, friendly working-class London builder in his fifties, deep gravelly voice, cheerful, matey and slow.',
'baz':'An exhausted, cheerful young Liverpool man, strong Scouse accent, light nasal voice, breathless and deadpan.',
}
END=' Lively natural comic timing. Read the provided dialogue exactly, with clear words. No extra words, interjections, laughter or ad-libs.'
def prompt(who,text):
    return C[who]+(' Say it with real force and energy, without distorting.' if '!' in text and who not in('men','mum','dir','n1','sis') else '')+END
