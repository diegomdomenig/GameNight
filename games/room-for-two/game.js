'use strict';
// Room for Two. One rule: write what exactly one other person writes.
const ROUNDS = 12, POINTS = 1, MAX_LEN = 24;
const T = { write: 45000, closed: 1500, open: 1800, same: 9000, vote: 20000, verdict: 2500, board: 5500, score: 3500 };
const SEATS = [0, 1, 2, 3];

// Question | answer weight | answer weight ...   The answers are only for the robot players.
const DECK = `
Something you should never put in a dishwasher | cat 4 | knife 4 | phone 3 | wooden spoon 3 | laptop 2 | wine glass 2
The worst thing to hear from your dentist | oops 5 | this will hurt 4 | hmm 2 | uh oh 3 | root canal 3 | when did you last floss 1
A bad place to fall asleep | bus 3 | toilet 3 | bath 4 | work 4 | church 2 | at the wheel 3
Something a ghost would complain about | noise 3 | the cold 3 | the living 3 | dust 3 | the neighbours 2 | hoovers 2
The first thing to go missing on holiday | passport 4 | sunglasses 4 | keys 3 | phone charger 3 | luggage 3 | patience 1
A terrible name for a boat | Leaky 4 | Titanic 4 | Sinky 4 | Anchor 2 | Submarine 2 | Bob 2
Something you never want to find in your shoe | spider 5 | scorpion 3 | stone 3 | mouse 3 | foot 2 | slug 2
A job a cat would be fired from | dog walker 3 | postman 2 | security guard 4 | lifeguard 4 | waiter 3 | fishmonger 3
Something everyone pretends to enjoy | opera 3 | kale 3 | small talk 4 | running 3 | charades 2 | work 3
The worst thing to spill on a white carpet | red wine 6 | blood 3 | coffee 4 | curry 3 | paint 2 | beetroot 2
Something you should not say at a wedding | I object 5 | no 3 | my ex 2 | oops 2 | how much was this 1 | it won't last 3
What a dog thinks about all day | food 5 | squirrels 4 | walkies 4 | balls 4 | sticks 2 | cats 2
A bad thing to bring to a picnic | ants 4 | soup 5 | wasps 3 | bear 2 | rain 2 | ironing board 1 | fondue 2
Something that is always sticky for no reason | door handle 3 | toddler 4 | kitchen floor 3 | honey jar 4 | remote control 3 | bus seat 2
The worst superpower | bad breath 3 | invisible toe 1 | sweating 3 | talking to pigeons 2 | sneezing 3 | being slow 3
An animal that would make a good boss | lion 3 | elephant 4 | owl 4 | penguin 2 | wolf 3 | bee 2
An animal that would be rude in a restaurant | seagull 4 | goat 4 | pig 4 | monkey 3 | goose 3 | camel 2
Something you find at the bottom of every handbag | tissue 4 | receipt 4 | lipstick 3 | crumbs 4 | coins 3 | pen 2
The worst thing to step on barefoot | plug 5 | slug 4 | toy brick 3 | drawing pin 4 | wet sock 1 | hedgehog 2
A bad present for your grandmother | skateboard 4 | drum kit 3 | tattoo 3 | snake 3 | socks 2 | trampoline 2 | motorbike 2
Something you should never do in a lift | jump 5 | fart 6 | sing 3 | dance 2 | stare 2 | light a fire 1
What the moon is secretly made of | cheese 5 | dust 3 | chalk 2 | flour 1 | rice pudding 2 | ice cream 2 | mashed potato 2
Something you'd steal from a hotel room | towel 5 | soap 3 | bathrobe 4 | slippers 3 | shampoo 3 | teabags 1 | kettle 1
A food that is impossible to eat elegantly | spaghetti 5 | ribs 4 | taco 3 | burger 3 | corn on the cob 3 | mango 2
The most annoying sound in the world | snoring 5 | alarm clock 4 | car alarm 3 | chewing 4 | mosquito 3 | crying baby 2 | leaf blower 2
Something a pirate would forget | eye patch 4 | parrot 4 | map 4 | anchor 2 | sword 2 | wooden leg 3
A bad hobby for someone who is clumsy | juggling 3 | pottery 4 | knife throwing 4 | tightrope walking 2 | archery 2 | ballet 3
Something that should come with a warning label | children 4 | chilli 3 | tequila 3 | love 3 | in-laws 2 | marriage 3
The worst animal to share a bed with | hedgehog 5 | crocodile 3 | elephant 3 | snake 4 | skunk 3 | octopus 2
An excuse for being late that nobody believes | traffic 5 | alarm didn't go off 3 | dog ate my keys 2 | aliens 3 | flat tyre 3 | lost my keys 2
Something you'd regret getting tattooed on your face | ex's name 4 | spider 3 | a face 2 | moustache 4 | phone number 2 | shopping list 1 | barcode 2
What a snowman dreams of | summer 5 | carrots 4 | the beach 4 | a new nose 2 | legs 3 | snow 2
The worst thing to run out of | toilet paper 6 | coffee 4 | money 4 | petrol 3 | wine 3 | air 2
Something that is better when somebody else does it | ironing 4 | cooking 4 | cleaning 4 | driving 3 | taxes 3 | dishes 3
A terrible flavour of ice cream | fish 5 | garlic 5 | onion 3 | liver 2 | cabbage 2 | cheese 2 | mustard 1
Something a robot would be jealous of | feelings 4 | sleep 3 | food 3 | love 4 | hair 2 | toaster 2 | holidays 1
The worst place to get the hiccups | funeral 5 | wedding 3 | library 4 | job interview 3 | church 3 | operating theatre 2
Something you only do when you are home alone | sing 4 | dance 4 | walk around naked 4 | talk to myself 3 | eat from the pan 2 | burp 2
What a cow would buy with its own money | grass 5 | bell 3 | field 3 | hat 2 | milk 3 | fly swatter 2
A bad thing to shout in a library | fire 5 | bingo 4 | quiet 4 | goal 3 | spider 1 | hello 2
An object that is secretly judging you | mirror 5 | bathroom scales 5 | fridge 3 | treadmill 3 | clock 2 | phone 2
Something nobody has ever finished | ironing 2 | jigsaw puzzle 3 | diet 3 | pot of herbs 1 | to-do list 4 | terms and conditions 4 | lip balm 2
The worst thing to find in your soup | hair 5 | fly 5 | tooth 3 | finger 3 | plaster 3 | eyeball 1
A vegetable with a terrible personality | cabbage 3 | brussels sprout 4 | onion 5 | celery 3 | turnip 3 | aubergine 1
A vegetable you would trust with a secret | potato 5 | carrot 4 | onion 3 | broccoli 3 | cabbage 2 | leek 1
Something you should not do on a first date | cry 4 | propose 5 | fart 4 | talk about your ex 4 | bring your mother 3 | burp 2
The worst thing to be allergic to | chocolate 4 | water 5 | cheese 3 | cats 2 | dogs 2 | wine 2 | your partner 1
What aliens would take home as a souvenir | cow 5 | human 3 | fridge magnet 3 | cat 3 | umbrella 2 | toilet 2 | traffic cone 1
A bad thing to use as a pillow | brick 4 | cactus 5 | hedgehog 3 | rock 3 | cheese 1 | laptop 2
Something that always breaks just after the guarantee ends | washing machine 5 | toaster 3 | phone 4 | kettle 3 | fridge 3 | dishwasher 2
Something dads do too loudly | sneeze 6 | snore 5 | yawn 3 | laugh 2 | sing 2 | phone calls 2
Something mums always have in their bag | tissues 6 | plasters 4 | snacks 4 | wet wipes 3 | mints 3 | umbrella 2
The first thing you would save from a flood | cat 3 | phone 4 | photos 4 | dog 4 | wine 2 | passport 3
A bad place to keep your money | fridge 3 | mattress 4 | sock 4 | bin 3 | fireplace 2 | oven 2 | washing machine 2
Something you can do with a banana besides eat it | phone 5 | slip on it 4 | throw it 3 | bake bread 2 | boomerang 2 | feed a monkey 2
What you would do first if you were invisible | steal 3 | scare someone 5 | spy 4 | rob a bank 4 | go to the cinema 2 | walk naked 2
Something that makes you feel instantly old | teenagers 4 | knees 4 | back pain 4 | birthday 3 | new music 3 | stairs 2 | grey hair 3
Something you should never microwave | egg 4 | fish 4 | fork 5 | tin foil 4 | hamster 2 | phone 1
A terrible thing to say when you meet a baby | ugly 4 | what is it 3 | looks like a potato 3 | yuck 2 | oh dear 3 | is it real 1
The worst seat on a plane | middle 5 | next to the toilet 4 | by a baby 3 | back row 3 | the wing 3 | the toilet 1
An animal that looks like it knows your secrets | owl 5 | cat 5 | crow 3 | goat 2 | octopus 3 | horse 2
An animal that needs a haircut | sheep 4 | yak 3 | lion 4 | highland cow 4 | poodle 3 | orangutan 2 | pony 1
Something you would find in a witch's fridge | frog 4 | eyeballs 3 | newt 2 | leftovers 2 | potion 3 | bat wings 3 | toad 2
What a witch would use if her broom broke | vacuum cleaner 5 | mop 5 | rake 3 | bicycle 2 | taxi 2 | bus 2
Something a vampire would order in a cafe | tomato juice 4 | red wine 2 | blood orange juice 3 | bloody mary 4 | rare steak 3 | black pudding 3
The worst thing to happen on a stage | trip over 4 | forget your lines 5 | trousers fall down 4 | sneeze 1 | faint 2 | silence 2
A bad material for underwear | sandpaper 5 | wool 4 | metal 3 | leather 3 | glass 2 | cardboard 2 | paper 2
A bad material for an umbrella | paper 5 | cheese 1 | lace 3 | wool 3 | net 3 | sugar 2 | lead 1
Something people do in the car when they think nobody sees | pick their nose 6 | sing 5 | cry 2 | dance 2 | eat 2 | swear 3
Something that is never as good as in the photo | burger 5 | hotel room 4 | me 4 | beach 3 | hotel pool 2 | haircut 2
A bad thing to collect | toenails 5 | debts 3 | spiders 2 | dust 3 | parking tickets 3 | teeth 2 | enemies 2
The laziest animal | sloth 5 | cat 4 | koala 3 | panda 4 | husband 1 | snail 2
What pigeons talk about | bread 5 | statues 4 | crumbs 4 | cats 2 | chips 3 | the weather 2 | poo 2
Something that smells better than it tastes | coffee 5 | soap 4 | candle 3 | popcorn 3 | vanilla 3 | perfume 3
Something that tastes better than it smells | cheese 6 | fish 3 | garlic 3 | egg 3 | durian 3 | cabbage 2
The worst thing to drop off a balcony | phone 5 | plant pot 4 | piano 3 | keys 3 | baby 2 | trousers 1 | cake 1
Something you would hide from a houseguest | good biscuits 4 | dirty laundry 4 | diary 3 | chocolate 3 | underwear 3 | the mess 2
Something guests always ask for at the wrong moment | wifi password 5 | the toilet 4 | coffee 2 | salt 2 | a towel 3 | ice 2
How to get rid of guests who will not leave | yawn 5 | go to bed 4 | put on pyjamas 3 | turn off the lights 3 | play the bagpipes 1 | start cleaning 3
A bad thing to be stuck in | traffic 5 | lift 5 | mud 3 | chimney 3 | toilet 2 | marriage 1 | meeting 3
Something you would not want to see your pilot doing | sleeping 5 | drinking 4 | crying 3 | praying 4 | reading the manual 3 | parachuting 2
Something you would not want your surgeon to say | oops 5 | what is that 2 | where's my watch 3 | first time 3 | sorry 2 | uh oh 3
The worst thing to have for breakfast | soup 2 | liver 2 | nothing 3 | vodka 3 | sardines 3 | onion 2 | cold pizza 2
Something you would never lend to a friend | toothbrush 6 | car 4 | underwear 4 | money 4 | partner 3 | phone 1
A bad way to wake somebody up | cold water 5 | trumpet 4 | drum 2 | screaming 4 | slap 3 | vacuum cleaner 2
Something you say but never mean | I'm fine 5 | sorry 3 | see you soon 2 | on my way 4 | I love it 3 | no problem 3
What a teenager would put on a coat of arms | phone 6 | pizza 4 | bed 4 | headphones 3 | hoodie 2 | trainers 1
What would be on your garden gnome's bucket list | fishing 4 | travel 3 | escape 3 | swimming 2 | new hat 4 | sit down 2 | see the sea 2
Something a penguin would complain about | the cold 5 | fish 4 | ice 3 | seals 3 | walking 2 | formal wear 4
A bad pet for a small flat | elephant 4 | horse 5 | cow 2 | giraffe 4 | crocodile 3 | peacock 2
A sport that would be better with a glass of wine | golf 4 | darts 4 | bowling 3 | chess 3 | cricket 2 | tennis 3 | curling 2
A sport that would be funnier on ice | football 4 | tennis 3 | sumo wrestling 4 | basketball 3 | golf 2 | boxing 2
A sport that would be funnier in high heels | football 5 | running 3 | rugby 4 | hurdles 3 | skiing 2 | boxing 2 | climbing 2
Something you should never cut yourself | your hair 6 | your fringe 4 | the cable 3 | your toe 1 | your finger 3 | glass 1
The bravest kitchen object | oven glove 4 | knife 3 | toaster 3 | egg timer 1 | potato peeler 2 | frying pan 4 | corkscrew 2
The most useless kitchen gadget | egg slicer 4 | garlic press 3 | melon baller 3 | banana slicer 2 | juicer 3 | fondue set 3 | bread maker 2
The kitchen object most likely to start a band | frying pan 4 | wooden spoon 4 | kettle 4 | whisk 3 | saucepan 2 | blender 3
Something that always disappears in the wash | sock 6 | button 2 | colour 3 | tissue 2 | money 2 | will to live 1
Where all the lost socks go | sock heaven 4 | behind the machine 4 | under the bed 4 | the moon 2 | the drain 2 | another dimension 3
A bad thing to find under your bed | monster 5 | spider 3 | dust 3 | old sandwich 3 | body 2 | burglar 2 | clown 2
A bad place for a clown to appear | funeral 5 | forest 3 | bedroom 4 | hospital 3 | bathroom 3 | mirror 1
Something that is scarier at night | forest 5 | clown 3 | cellar 4 | noises 3 | dolls 3 | cemetery 4
A word for the noise you make when you sit down | oof 5 | ahh 5 | ugh 3 | ooh 2 | hmpf 2 | creak 2
Something you do to look busy at work | type loudly 4 | frown 3 | carry papers 4 | sigh 3 | open a spreadsheet 3 | walk fast 3
The worst thing to hear at three in the morning | footsteps 3 | phone 3 | baby 3 | scream 2 | dripping tap 3 | mosquito 4 | doorbell 2
Something you would do with one extra hour a day | sleep 6 | read 4 | nothing 4 | eat 2 | exercise 2 | nap 3
Something that never fits back in its box | tent 5 | christmas tree 4 | air mattress 3 | board game 2 | fairy lights 3 | sleeping bag 4
A bad thing to take camping | piano 2 | teenager 3 | hair dryer 4 | high heels 3 | television 3 | white trousers 2 | suitcase 2
Something you would trade for a good night's sleep | money 3 | chocolate 3 | my phone 3 | children 4 | husband 3 | wine 2 | kidney 2
The best thing to throw at a bad comedian | tomato 6 | egg 4 | shoe 4 | cabbage 3 | pie 3 | money 1
Something you should not juggle | knives 5 | eggs 4 | babies 4 | chainsaws 3 | hedgehogs 2 | cats 2
A bad thing to say to a police officer | oink 2 | catch me 3 | nice hat 4 | I'm drunk 3 | hold my beer 4 | do you know who I am 2
Something a snail could be proud of | house 5 | trail 3 | shell 4 | patience 3 | no rent 2 | good posture 1
The animal with the worst handwriting | octopus 3 | chicken 5 | snake 3 | crab 3 | elephant 2 | horse 2 | spider 2
The animal you would least like to see on a bicycle | bear 5 | giraffe 3 | elephant 4 | goose 2 | octopus 3 | snake 2
The animal you would want as a lawyer | shark 5 | fox 4 | owl 4 | snake 3 | parrot 2 | crocodile 2
The animal that would win a staring contest | owl 5 | fish 4 | cat 4 | cow 2 | snake 3 | chameleon 2
The animal that would be the worst babysitter | crocodile 4 | cuckoo 3 | shark 3 | lion 3 | cat 3 | goose 2 | wolf 3
Something you would put on a scarecrow to make it scarier | clown mask 4 | sunglasses 2 | chainsaw 3 | fangs 3 | tax form 2 | red eyes 3 | knife 2
A bad thing to wear to the beach | wool jumper 4 | suit 4 | ski boots 3 | nothing 4 | fur coat 3 | high heels 3
A bad thing to wear to a job interview | pyjamas 5 | bikini 4 | flip flops 4 | nothing 3 | clown nose 2 | crown 1
Something you always buy and never use | gym membership 5 | bread maker 2 | salad 4 | diary 3 | candles 3 | yoga mat 4 | exercise bike 3
What you find when you clean behind the sofa | coins 5 | dust 4 | crumbs 3 | remote control 3 | pen 2 | sock 3
A bad thing to hide a surprise party behind | curtain 4 | glass door 4 | lamp 3 | plant 3 | cat 1 | the guest 2 | sofa 2
Something you'd find in a very bad museum | dust 3 | socks 3 | spoons 3 | gift shop 3 | toenails 2 | bricks 2 | photocopies 2
The most dangerous part of a birthday party | balloons 2 | cake 3 | candles 4 | singing 3 | clown 4 | aunties 2 | speech 2
The worst gift to unwrap in front of everybody | underwear 6 | bathroom scales 4 | nose hair trimmer 3 | self-help book 3 | socks 2 | deodorant 3
Something you'd never want to share with your boss | bed 4 | lift 4 | bath 4 | secret 3 | sauna 3 | toilet 2 | umbrella 1
Something that takes much longer than they say | flat-pack furniture 5 | building work 3 | haircut 1 | delivery 3 | jigsaw 1 | getting ready 4 | airport security 2
Something you'd do if you were king for a day | sleep 3 | ban mondays 4 | nap 2 | cancel taxes 4 | eat cake 3 | wear a crown 3
Something that should be banned | mondays 5 | leaf blowers 3 | alarm clocks 4 | mosquitoes 4 | raisins 2 | meetings 3
A bad ingredient in a cake | salt 4 | garlic 4 | raisins 3 | fish 4 | onion 3 | soap 2
A pizza topping that starts an argument | pineapple 6 | anchovies 5 | banana 3 | sweetcorn 3 | tuna 2 | egg 2 | chocolate 1
Something you'd put in a sandwich when the fridge is empty | crisps 5 | ketchup 3 | butter 3 | bread 4 | sugar 2 | tears 2 | banana 2
A food that looks like it is from another planet | octopus 3 | dragon fruit 5 | artichoke 4 | oyster 4 | jelly 2 | romanesco 2 | lychee 2
A drink that tastes like punishment | cough syrup 4 | kale smoothie 4 | gin 2 | prune juice 3 | warm beer 4 | cold coffee 2 | tequila 3
Something you'd find in a giant's pocket | sheep 3 | tree 3 | boulder 3 | people 3 | handkerchief 4 | beans 3 | cow 2
What a dragon uses its fire for at home | barbecue 5 | toast 5 | candles 3 | heating 3 | marshmallows 4 | tea 2
A reason a knight would call in sick | rust 5 | dragon burns 3 | stuck in armour 3 | horse ate it 1 | bad back 3 | scared 3 | cold 2
Something a king would hide under his crown | bald patch 5 | sandwich 4 | snacks 3 | nits 2 | bad hair 3 | mouse 2
What a mermaid keeps in her handbag | comb 4 | shells 4 | mirror 3 | fish 3 | lipstick 2 | towel 2 | pearls 3
Something you would not want to come alive at night | dolls 5 | sofa 2 | garden gnomes 4 | vacuum cleaner 3 | fridge 2 | teddy bear 3 | statues 3
The household object that hates you most | printer 5 | alarm clock 4 | coffee table 3 | bathroom scales 3 | vacuum cleaner 3 | iron 2
Something everybody owns too many of | mugs 4 | plastic bags 5 | socks 2 | shoes 4 | cables 4 | pens 2
What is really in the drawer nobody opens | batteries 5 | cables 3 | old keys 4 | takeaway menus 4 | string 3 | candles 2 | rubber bands 2
Something you lose while you are holding it | phone 6 | glasses 4 | temper 3 | keys 4 | balance 2 | pen 1
The worst thing to do right after washing your car | park under a tree 5 | crash 3 | drive in mud 4 | rain dance 2 | sell it 1 | feed the birds 3
Something you'd hear on the worst guided tour | I'm lost too 5 | run 3 | oops 2 | wrong bus 3 | don't touch that 2 | it's closed 4
A bad place to propose marriage | funeral 5 | toilet 5 | dentist 2 | traffic jam 2 | supermarket 3 | someone else's wedding 3 | court 2
Something you'd rather do than go to the gym | sleep 5 | eat 4 | nothing 3 | taxes 2 | ironing 3 | watch paint dry 2
The most suspicious thing to buy at midnight | shovel 5 | rope 5 | bin bags 3 | bleach 3 | duct tape 3 | cucumber 2
Something you would not want to find in a bouncy castle | hedgehog 5 | nail 2 | cactus 4 | knife 3 | grandma 2 | needle 3
A bad thing to whisper to a stranger | I know 3 | run 5 | boo 3 | I love you 4 | help 2 | you smell nice 3 | they're coming 2
A bad thing to say on a crowded bus | who farted 5 | I feel sick 5 | fire 2 | everyone sing 2 | I'm the driver 3 | tickets please 3
Something people brag about that nobody cares about | their car 4 | their kids 4 | crypto 3 | marathons 4 | their diet 3 | getting up early 3
Something that is impossible to fold | fitted sheet 6 | map 4 | cat 2 | tent 3 | pushchair 3 | octopus 1
What you do when you forget someone's name | say mate 4 | cough 2 | smile 4 | call them darling 3 | run away 3 | ask their surname 2 | introduce my partner 3
The first sign that you are on a bad holiday | rain 5 | lost luggage 4 | cockroach 4 | building site 3 | no toilet paper 2 | smell 2
Something you'd grab to fight off a burglar | frying pan 5 | umbrella 3 | baseball bat 4 | lamp 3 | slipper 2 | rolling pin 3 | cat 2
Something you would not want to share a tent with | bear 5 | snorer 5 | wasp 3 | skunk 3 | mother-in-law 3 | mosquito 3
`;
const QUESTIONS = DECK.trim().split('\n').map((line) => {
  const [q, ...rest] = line.split('|').map((x) => x.trim());
  return { q, answers: rest.map((r) => { const m = /^(.+) (\d)$/.exec(r); return { text: m[1], weight: Number(m[2]) }; }) };
});
const BY_TEXT = new Map(QUESTIONS.map((q) => [q.q, q]));

// ---------- comparing answers ----------
const clean = (text) => text.replace(/[\s\p{C}]+/gu, ' ').trim();
function key(text) {
  let k = text.normalize('NFKD').toLowerCase().replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss').replace(/ø/g, 'o').replace(/æ/g, 'ae').replace(/œ/g, 'oe').replace(/ł/g, 'l').replace(/ı/g, 'i');
  k = k.replace(/['’‘`´]/g, '').replace(/[^\p{L}\p{N}\p{M}]+/gu, ' ').trim().replace(/^(?:an?|the) (?=.)/, '').replace(/ /g, '');
  if (k.length > 2 && /[^s]s$/.test(k)) k = k.slice(0, -1); // one simple plural s
  // so that box/boxes, baby/babies and potato/potatoes meet: both sides lose the same letter
  return k.replace(/ie$/, 'y').replace(/(sh|ch|x|ss|zz|o)e$/, '$1');
}

// ---------- helpers ----------
const waiting = (s) => (s.phase === 'write' ? SEATS.filter((i) => s.answers[i] === null)
  : s.phase === 'vote' && s.vote.result === null ? SEATS.filter((i) => s.vote.votes[i] === null) : []);
const pairKey = (a, b) => [a.join(), b.join()].sort().join('|');
function openPairs(s) {
  const out = [];
  s.groups.forEach((a, i) => s.groups.slice(i + 1).forEach((b) => { if (!s.tried.includes(pairKey(a, b))) out.push([a[0], b[0]]); }));
  return out;
}
function makeGroups(answers) {
  const groups = [];
  SEATS.forEach((i) => {
    if (!answers[i]) return;
    const g = groups.find((x) => key(answers[x[0]]) === key(answers[i]));
    if (g) g.push(i); else groups.push([i]);
  });
  return groups;
}
function startRound(s, ctx) {
  s.round++; s.phase = 'write'; s.answers = [null, null, null, null]; s.opened = []; s.groups = null; s.tried = []; s.vote = null; s.outcome = null;
  ctx.emit('question', { round: s.round }); ctx.timer(T.write, 'write');
}
function startReveal(s, ctx) { s.phase = 'reveal'; s.order = ctx.rng.shuffle(SEATS); ctx.timer(T.closed, 'open'); }
function startSame(s, ctx) {
  s.vote = null;
  if (!openPairs(s).length) return startBoard(s, ctx);
  s.phase = 'same'; ctx.timer(T.same, 'same');
}
function startBoard(s, ctx) {
  s.phase = 'board';
  const pairs = s.groups.filter((g) => g.length === 2), crowd = s.groups.filter((g) => g.length > 2).flat(), alone = s.groups.filter((g) => g.length === 1).flat().sort();
  const blank = SEATS.filter((i) => !s.answers[i]);
  s.outcome = { pairs, crowd, alone, blank, gained: SEATS.map((i) => (pairs.some((p) => p.includes(i)) ? POINTS : 0)) };
  ctx.emit('board', { pairs, crowd, alone, blank }); ctx.timer(T.board, 'board');
}
function decide(s, ctx) {
  const v = s.vote;
  v.votes = v.votes.map((x) => x === true); v.result = v.votes.filter(Boolean).length >= 3;
  if (v.result) s.groups = s.groups.filter((g) => g[0] !== v.a[0] && g[0] !== v.b[0]).concat([v.a.concat(v.b).sort()]).sort((x, y) => x[0] - y[0]);
  ctx.emit('verdict', { same: v.result }); ctx.timer(T.verdict, 'verdict');
}
const best = (s) => SEATS.filter((i) => s.scores[i] === Math.max(...s.scores));

// ---------- robots ----------
function alike(a, b) { // would a reasonable person call these the same thing?
  const words = (t) => clean(t).split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 2).map(key), x = key(a), y = key(b);
  if (x.length > 2 && y.length > 2 && (x.includes(y) || y.includes(x))) return true;
  if (words(a).some((w) => words(b).includes(w))) return true;
  let row = [...Array(y.length + 1).keys()]; // spelling mistakes
  for (let i = 1; i <= x.length; i++) { const next = [i]; for (let j = 1; j <= y.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (x[i - 1] === y[j - 1] ? 0 : 1)); row = next; }
  return Math.max(x.length, y.length) > 4 && row[y.length] <= 2;
}

module.exports = {
  ROUNDS, POINTS, MAX_LEN, T, QUESTIONS, key,
  init(ctx) {
    const s = { phase: 'write', round: 0, deck: ctx.rng.shuffle(QUESTIONS.map((_, i) => i)).slice(0, ROUNDS), scores: [0, 0, 0, 0], order: [] };
    startRound(s, ctx);
    return s;
  },
  action(s, seat, a, ctx) {
    if (!SEATS.includes(seat)) return 'Please use your phone.';
    if (a.type === 'answer') {
      if (s.phase !== 'write') return 'It is not time to write.';
      if (s.answers[seat] !== null) return 'Your suitcase is already packed.';
      if (typeof a.text !== 'string' || a.text.length > 200) return 'Write a short answer.';
      const text = clean(a.text);
      if (!key(text)) return 'Write a word or two.';
      if (text.length > MAX_LEN) return `Keep it to ${MAX_LEN} letters.`;
      s.answers[seat] = text; ctx.emit('sent', { seat });
      if (!waiting(s).length) startReveal(s, ctx);
      return undefined;
    }
    if (a.type === 'same') {
      if (s.phase !== 'same') return 'Not now.';
      const find = (n) => (Number.isInteger(n) ? s.groups.find((g) => g[0] === n) : null), x = find(a.a), y = find(a.b);
      if (!x || !y || x === y) return 'Pick two different answers.';
      if (s.tried.includes(pairKey(x, y))) return 'You have already voted on those two.';
      s.tried.push(pairKey(x, y));
      const texts = [s.answers[x[0]], s.answers[y[0]]];
      s.phase = 'vote'; s.vote = { by: seat, a: x, b: y, texts, votes: SEATS.map((i) => (i === seat ? true : null)), result: null };
      ctx.emit('propose', { by: seat, texts }); ctx.timer(T.vote, 'vote');
      return undefined;
    }
    if (a.type === 'vote') {
      if (s.phase !== 'vote' || s.vote.result !== null) return 'There is no vote right now.';
      if (s.vote.votes[seat] !== null) return 'You have already voted.';
      if (typeof a.yes !== 'boolean') return 'Say yes or no.';
      s.vote.votes[seat] = a.yes;
      if (!waiting(s).length) decide(s, ctx);
      return undefined;
    }
    return 'That is not possible here.';
  },
  timeout(s, name, ctx) {
    if (s.phase === 'write') { s.answers = s.answers.map((x) => (x === null ? '' : x)); return startReveal(s, ctx); }
    if (s.phase === 'reveal') {
      if (s.opened.length < 4) {
        const seat = s.order[s.opened.length];
        s.opened.push(seat); ctx.emit('open', { seat, blank: !s.answers[seat] });
        return ctx.timer(T.open, 'open');
      }
      s.groups = makeGroups(s.answers);
      return startSame(s, ctx);
    }
    if (s.phase === 'same') return startBoard(s, ctx);
    if (s.phase === 'vote') return s.vote.result === null ? decide(s, ctx) : startSame(s, ctx);
    if (s.phase === 'board') {
      s.phase = 'score'; s.scores = s.scores.map((x, i) => x + s.outcome.gained[i]);
      ctx.emit('score', { gained: s.outcome.gained });
      return ctx.timer(T.score, 'score');
    }
    if (s.phase === 'score') {
      if (s.round < ROUNDS) return startRound(s, ctx);
      s.phase = 'end'; ctx.emit('finish', { winners: best(s) });
    }
    return undefined;
  },
  table(s) {
    const v = s.phase === 'vote' ? s.vote : null;
    return {
      phase: s.phase, waiting: waiting(s), round: s.round, rounds: ROUNDS, question: QUESTIONS[s.deck[s.round - 1]].q, scores: s.scores,
      sent: s.answers.map((a) => !!a), answers: s.answers.map((a, i) => (s.opened.includes(i) ? a : null)), groups: s.groups,
      vote: v && { by: v.by, a: v.a, b: v.b, texts: v.texts, voted: SEATS.filter((i) => v.result !== null || v.votes[i] !== null), votes: v.result === null ? null : v.votes, result: v.result },
      outcome: s.outcome,
    };
  },
  phone(s, i) {
    const v = { phase: s.phase, yourMove: waiting(s).includes(i), round: s.round, rounds: ROUNDS, question: QUESTIONS[s.deck[s.round - 1]].q, score: s.scores[i], mine: s.answers[i] };
    if (s.phase === 'same') { v.groups = s.groups.map((g) => ({ seats: g, text: s.answers[g[0]] })); v.pairs = openPairs(s); }
    if (s.phase === 'vote') v.vote = { by: s.vote.by, texts: s.vote.texts, mine: s.vote.votes[i], result: s.vote.result };
    if (s.phase === 'score' || s.phase === 'end') {
      const g = s.groups.find((x) => x.includes(i)) || [];
      v.fate = ['blank', 'alone', 'pair', 'crowd', 'crowd'][g.length]; v.with = g.filter((x) => x !== i);
    }
    return v;
  },
  over(s) {
    if (s.phase !== 'end') return null;
    const winners = best(s), top = s.scores[winners[0]];
    if (!top) return { headline: 'The ark left without you', detail: 'Not one pair in twelve questions. You are all originals.', winners };
    return {
      headline: ['The best seat on the ark', 'There was room for you both', 'There was room for all three', 'There was room for everybody'][winners.length - 1],
      detail: `Boarded ${top} ${top === 1 ? 'time' : 'times'} in ${ROUNDS} questions.`, winners,
    };
  },
  bot(v, seat, rng) {
    if (v.phase === 'vote') return { type: 'vote', yes: alike(...v.vote.texts) || rng.chance(0.15) };
    if (v.phase !== 'write') return null;
    const list = (BY_TEXT.get(v.question) || { answers: [{ text: 'cat', weight: 1 }] }).answers;
    let n = rng.int(list.reduce((t, a) => t + a.weight, 0));
    return { type: 'answer', text: list.find((a) => (n -= a.weight) < 0).text };
  },
};
