'use strict';
// 320 nouns chosen for Follow My Lantern. One per line: word: associations (used only by the robot players).
const LIST = `
candle: wax light hot night party romantic home
moth: wings night flying small light animal
hedgehog: sharp small animal night garden forest slow
bee: wings flying sweet small yellow garden
honey: sweet yellow food sticky gold
moon: night round sky light white
sock: clothes warm soft foot home small smell
owl: wings night flying animal forest wise tree
badger: animal night forest hole stripes garden
squirrel: animal tail forest small fast nuts
fox: animal tail forest night clever orange
wolf: animal tail forest night danger teeth
spider: small animal danger web legs dark home
butterfly: wings flying colourful summer garden small
snail: slow small animal garden round shell
turtle: slow animal sea green shell old
frog: green animal water jump small
crow: wings flying black loud animal
goose: wings flying white farm loud animal
swan: wings white water animal royal
penguin: wings cold animal sea ice black
parrot: wings flying colourful loud animal green
peacock: colourful wings animal royal tail garden
eagle: wings flying sky animal fast sharp
bat: wings night flying sport dark animal
whale: sea big animal water heavy tail
shark: sea danger teeth animal fast sharp tail
octopus: sea animal legs soft water clever
crab: sea beach sharp animal small red
lobster: sea red food animal expensive
oyster: sea food shell expensive round
dolphin: sea clever animal jump water fast
camel: animal hot slow travel desert big
donkey: animal farm slow grey ears old
goat: animal farm milk horns mountain
pig: animal farm pink food dirty
rabbit: animal ears jump soft small fast
mouse: animal small tail computer grey quiet
mole: animal dark hole skin garden small
bear: animal big forest danger winter soft heavy
elephant: animal big grey heavy ears
giraffe: animal long tall yellow neck
zebra: animal stripes white fast black
tiger: animal stripes danger orange teeth fast
monkey: animal tail clever fun jump
snake: animal long danger green teeth
pony: animal farm small tail child
worm: animal long small garden soft
nest: home round wooden animal small spring
feather: soft light white wings flying
apple: round food sweet red green healthy
banana: yellow food sweet long fruit
cherry: red small round sweet fruit
lemon: yellow round fruit food drink
grape: small round fruit wine green
peach: soft round sweet fruit skin summer
melon: round green sweet big summer fruit
coconut: round hard white beach milk fruit
onion: round food kitchen crying white garden
garlic: white food kitchen smell small
carrot: orange long food garden healthy
potato: brown food kitchen farm round
tomato: red round food garden summer
mushroom: forest food small brown round danger
pumpkin: orange round big garden autumn food
chilli: red hot food small danger
pepper: hot black food kitchen green
salt: white food kitchen sea small
sugar: white sweet food kitchen small
butter: yellow soft food kitchen milk
cheese: yellow food smell milk hole
egg: round food white farm breakfast
bread: food warm kitchen breakfast soft white farm
toast: hot breakfast food party drink brown
waffle: sweet breakfast hot food square
biscuit: sweet round food small tea
cake: sweet party food birthday kitchen round
chocolate: sweet brown food love small expensive
soup: hot food kitchen winter bowl warm
noodle: long food soft hot kitchen
sausage: long food hot summer brown
pizza: round hot food flat cheese party
burger: round food fast hot
popcorn: food white cinema fun loud
pickle: green food glass kitchen
coffee: hot drink black breakfast brown work
cork: wine round light small brown drink
kettle: hot water kitchen metal tea
teapot: hot drink kitchen round old
mug: drink hot kitchen round breakfast
spoon: metal kitchen food small round
fork: sharp metal kitchen food road garden
knife: sharp metal kitchen danger tool
plate: round flat white kitchen food
oven: hot kitchen metal food square
fridge: cold kitchen food big white
blender: loud kitchen fast sharp food
apron: clothes kitchen work fabric
napkin: paper white food square party soft
jug: water kitchen glass drink milk
bottle: glass drink water wine long
barrel: wooden round big wine old
bucket: water round beach cleaning
basket: round hand wooden picnic food
sponge: soft water cleaning hole yellow kitchen small
soap: water cleaning white smell bathroom small
towel: soft water fabric beach bathroom
shower: water hot rain bathroom morning home warm
toilet: water bathroom white home paper cold
mirror: glass bathroom flat magic home hard
razor: sharp bathroom metal morning beard
comb: hair bathroom teeth small long hard
perfume: smell expensive glass love small bathroom
lipstick: red party face small love
pillow: soft white sleep home night
blanket: soft warm sleep home fabric picnic night
mattress: soft sleep home big heavy
hammock: sleep summer garden relaxing fabric tree
carpet: soft home flat fabric magic big warm
curtain: fabric soft home long theatre night
wardrobe: clothes home wooden big heavy
drawer: home wooden kitchen hidden clothes
ladder: tall wooden tool climbing danger garden
stool: wooden legs small kitchen bar
cradle: small sleep wooden child night
chimney: hot smoke tall home winter fire
roof: home top rain tall big garden
attic: home dark old top hidden small
balcony: home summer high garden small
staircase: home climbing tall wooden long big
key: metal small home music hidden door
padlock: metal hidden heavy key small
hammer: metal tool heavy loud
nail: sharp metal small tool finger hard
screw: small metal tool sharp round hard
saw: sharp metal tool wood teeth loud
axe: sharp metal tool wood danger heavy forest
drill: loud tool hole metal school
shovel: tool metal garden snow hole
rake: tool garden autumn long teeth metal sharp
hose: long water garden summer fire green
lawnmower: garden loud summer green sharp
fence: garden wooden long farm tall
gate: garden wooden metal airport farm big
tractor: farm loud heavy slow work
barn: farm wooden big red animal old
hay: farm yellow dry animal soft food
tent: summer travel fabric sleep forest garden
campfire: hot night forest smoke stories
backpack: travel school heavy walking clothes fabric
compass: travel round metal school direction
map: travel paper flat treasure direction old
passport: travel small paper photo holiday flat
ticket: paper travel small cinema money fast
torch: light night dark tool fire small
match: fire small sport wooden love hot
ash: grey fire tree smoke hot soft
log: wooden heavy forest fire round
branch: wooden tree long bank forest
root: tree teeth garden hidden long
bark: tree dog loud forest brown hard
leaf: green tree autumn small garden
acorn: small tree autumn forest brown
moss: green soft forest wet small garden
mud: brown dirty wet soft farm water garden
puddle: water rain small wet jump cold
river: water long nature fish bank big
lake: big nature fish summer wet cold
island: sea beach travel holiday lonely small hot
volcano: hot danger mountain fire loud
desert: hot dry big yellow lonely
avalanche: snow mountain danger loud white
snowman: cold winter white round child
icicle: cold winter long sharp water
sledge: snow winter fast fun wooden child
ski: snow winter long fast sport cold flat
skate: ice winter fast sport shoe cold sharp
rainbow: sky colourful round weather
cloud: sky white soft rain weather big
lightning: sky fast danger loud electric
thunder: loud sky weather night scary big
fog: grey weather wet autumn white cold night
storm: loud danger weather sea wet
star: night sky light famous small sharp
comet: sky night fast tail space light
planet: round big space sky
rocket: fast space flying loud sky
telescope: space night long glass
shadow: dark black night quiet sun big
sunflower: yellow tall garden summer round
rose: red garden love sharp smell
daisy: white garden small spring yellow round
cactus: green sharp desert dry garden
bamboo: green long wooden fast tall garden hard
seed: small garden spring round bird food
greenhouse: garden glass hot plant big
anchor: sea metal heavy ship big
canoe: water long wooden sport river
sail: sea wind white fabric ship big
submarine: sea metal dark hidden long
lighthouse: sea tall night tower
harbour: sea ship travel fish city old
treasure: gold hidden expensive old sea metal
mermaid: sea tail magic long hair water
bridge: river long cards travel teeth big city
tunnel: dark long hole travel train big city
raft: water wooden flat slow river
paddle: water wooden flat sport long
wave: sea hand water beach hair
shell: sea beach hard small egg
umbrella: rain wet beach fabric weather round colourful
snorkel: sea summer holiday long water
bus: travel city big slow school
taxi: travel city yellow money night fast black
bicycle: travel sport round healthy city metal
ambulance: fast loud hospital white city
helicopter: flying loud sky fast metal
parachute: flying sky sport danger fabric
balloon: round party flying light child
wheel: round fast metal turn big
engine: loud metal hot heavy fast
petrol: danger expensive smell travel fire hot
bell: loud metal round school church gold
drum: loud round music stick
trumpet: loud metal music gold
violin: music wooden string small
piano: music heavy big black wooden
guitar: music wooden string loud
flute: music long metal hole
whistle: loud small sport metal round
microphone: loud music metal stage long black hand
radio: music loud old news kitchen small
headphone: music ears loud round
circus: fun tent animal child colourful big
witch: magic flying scary black night old
ghost: white night scary old quiet
dragon: fire flying danger green big hot
fairy: wings magic small flying garden
vampire: night teeth dark scary red old
robot: metal clever future work strong
doll: child small toy hair
dice: small square game white luck round
chess: game clever slow black quiet wooden
domino: game small black fall white
marble: small round glass game stone colourful
swing: child fun jump music garden wooden
trampoline: jump fun child round garden
carousel: round fun slow child colourful
firework: loud night party colourful sky
confetti: party paper colourful small wedding
ribbon: long party hair fabric gift colourful small
crown: gold royal head teeth round expensive metal
throne: royal gold hard old big wooden
castle: royal old big stone tall
sword: sharp metal long danger old
shield: metal old heavy round
arrow: sharp long fast direction love
target: round sport arrow work
goal: sport round football work big
racket: sport loud string tennis round
helmet: head hard sport round danger bicycle
medal: sport gold round metal
surfboard: sea sport beach summer flat water long
golf: sport green small slow hole round grass
dart: sharp sport small flying bar
scarf: neck warm clothes winter long
glove: hand warm clothes winter soft small
belt: long round clothes black
button: small round clothes hole
zip: metal clothes fast long small
pocket: clothes hidden small hand money
tie: neck work clothes long fabric party
needle: sharp small metal hole hospital long
thread: long fabric small sewing colourful
wool: soft warm winter animal fabric clothes
silk: soft expensive fabric elegant clothes
leather: skin black expensive animal shoe
diamond: expensive hard small ring stone
pearl: white round expensive sea small
ring: round gold love wedding small
clock: round time loud home old
hourglass: slow time old sand small
diary: paper hidden school time small
envelope: paper white flat small square
stamp: small paper square foot letter
pencil: long school wooden paper small
ink: black paper wet pen dark sea
chalk: white school dry small
crayon: child colourful school small long
glue: sticky school paper white small
ruler: long flat school old wooden
globe: round school travel big
magnet: metal strong kitchen red hard
battery: electric small metal power round
camera: travel photo black glass small party
screen: flat computer television cinema big black
bank: money river city work big
coin: money metal round small flat
wallet: money small hidden flat hand
lift: tall work city metal big
museum: old quiet city big expensive
hotel: travel sleep city holiday big
prison: dark key hidden lonely big cold
hospital: white work clean ill big
bandage: white long hospital soft small
tooth: white hard small body sharp
tongue: long body wet pink mouth soft food
knee: body leg round hard
thumb: body hand small nail round finger
bone: white hard body dog long
beard: face hair long wise winter soft
heart: love red body music round
brain: clever body head soft grey round
tear: water small eye paper sad
kiss: love mouth soft night party
wedding: love party white church gold
baby: small child sleep loud soft
astronaut: space flying brave white clever sky
detective: hidden clever hat night quiet work
thief: hidden night danger money quiet clever
`;
module.exports = LIST.trim().split('\n').map(line => {
  const [w, t] = line.split(': ');
  return { w, t: t.split(' ') };
});
