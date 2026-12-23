/* The love notes: 250 things she can do for him and 250 he may have done for her. One line is one task; the first word of the older ones is an id
   that saves may still hold. Every list is walked from end to end in a fixed, well mixed order, so nothing comes back before all of it was shown. */
const workshopDeeds = (() => {
  // Messages to send: the task, and words to start from. {id, text, say}
  const NOTES = [
    ['text-why','Tell him one reason you love him','I was just thinking about why I love you. I always feel safe with you.','One of the many reasons I love you: nobody makes me laugh like you do.','You have such a good heart. It is one of the reasons I love you.'],
    ['text-thanks','Thank him for something he does','Thank you for everything you do for us. I see it, and I am so grateful.','I don’t say it enough: thank you for taking such good care of me.','Just a thank you for being you. My days are better because of you.'],
    ['text-memory','Remind him of a favorite memory','Remember our first date? I still smile when I think about it.','I was just thinking about the day we met. Best day ever.','What is your favorite memory of us? Mine keeps changing, we have so many.'],
    ['text-miss','Let him know you miss him','I miss you. Hurry home to me.','Thinking of you right now. I can’t wait to see you.','The house is too quiet without you.'],
    ['text-proud','Tell him you are proud of him','I am so proud of you. I hope you know that.','I see how hard you work, and I am proud to be your wife.','You inspire me. I am proud of the man you are.'],
    ['text-flirt','Send him something flirty','You looked really good today. Just saying.','I would marry you all over again.','I have a crush on you. Still.'],
    ['text-date','Ask him out on a date','Are you free this weekend? I would like to take my husband on a date.','You, me, dinner. What do you say?','Date night soon? You pick the food, I pick the movie.'],
    ['text-day','Ask how his day is going','How is your day going? I am thinking about you.','What was the best part of your day so far?','Anything I can do to make your day easier?'],
    ['text-morning','Send him a good morning message','Good morning, handsome. I hope today is kind to you.','Good morning! You were the first thing I thought of.','Have a great day today. I am on your team.'],
    ['text-luck','Wish him luck with something today','You are going to do great today. I believe in you.','Good luck today! Tell me everything tonight.','Whatever happens today, you come home to me.'],
    ['text-song','Send him the name of a song for you two','This song came on and I thought of you.','I found a song that sounds like us.','Dance with me to this one tonight?'],
    ['text-smile','Send him something to make him smile','What do you call a bear with no teeth? A gummy bear. Love you.','I told the couch you are coming home. It is excited too.','You are my favorite notification.'],
    ['text-dinner','Ask what he feels like eating tonight','What sounds good for dinner? Tonight you choose.','I am thinking about dinner and about you. What would you love?','Shall I make your favorite tonight?'],
    ['text-lucky','Tell him how lucky you feel','I got so lucky with you.','Out of everyone in the world, I found you. How lucky am I?','I looked at you this morning and thought: lucky me.'],
    ['text-safe','Tell him he makes you feel at home','Home is wherever you are.','You are my favorite place to be.','Everything feels easier when you are near.'],
    ['text-three','Send him three words that describe him','Kind. Strong. Mine.','Funny, patient, handsome. That is you.','My best friend. That is three words, and it is you.'],
    ['text-future','Tell him something you look forward to with him','I can’t wait to grow old and silly with you.','Where should we go next, you and me?','I love our plans. I love making them with you.'],
    ['text-home','Tell him you can’t wait for tonight','I can’t wait to sit on the couch with you tonight.','Come home soon. I saved you a hug.','Counting the hours until I see you.'],
    ['text-sorry','Send him a kind word after a hard day','Today sounded hard. I am here, and I love you.','You don’t have to carry it alone. We are a team.','Leave the day at the door. I have a hug waiting.'],
    ['text-laugh','Remind him of something funny you two did','I just remembered that time we could not stop laughing.','I am laughing at our joke again. People are looking.','Nobody else would get our jokes, and I love that.'],
    ['text-night','Send him a goodnight message','Goodnight, my love. Today was better because of you.','Sleep well. I will be right here in the morning.','Last thought of the day: you.'],
    ['text-first','Tell him what you noticed about him first','The first thing I noticed was your smile. Still my favorite.','I knew you were different the day we met.','You had me at hello. Really.']];
  const HERS = [`
hug Hug him for ten whole seconds
kiss Kiss him for no reason at all
eyes Look him in the eyes and say I love you
proud Tell him what you admire about him
mine Tell him he is still the one you would choose
. Kiss him goodbye like you mean it
. Kiss him hello before you say anything else
. Kiss him on the forehead
. Kiss the back of his hand
. Kiss him on the cheek while he is busy
. Hug him from behind while he is standing at the sink
. Hug him until he lets go first
. Whisper something sweet in his ear
. Tell him he looks handsome today
. Tell him you love his laugh
. Tell him you love his voice
. Tell him you love his arms around you
. Tell him his smile still gets to you
. Tell him you feel safe with him
. Tell him he is a good man
. Tell him he is your best friend
. Tell him you are glad you married him
. Tell him what you love most about being his wife
. Tell him one thing he did this week that meant a lot
. Tell him something he taught you
. Tell him he makes the house feel like home
. Tell him you trust him
. Tell him you noticed how hard he worked today
. Tell him you believe in his dream
. Tell him the moment you knew he was the one
. Tell him you would say yes all over again
. Tell him the best part of your day was him
. Tell him thank you for something small
. Tell him thank you for something he did years ago
. Tell him you like the way he thinks
. Tell him he handled something really well
. Tell him he is easy to love
. Tell him you missed him, even if it was only an hour
. Tell him what you thought on your first date
. Tell him your favorite thing about his face
. Say his name and I love you, slowly
. Say I love you before he does today
. Say I love you in another language
. Say goodnight with a kiss and a thank you
. Wake him with a kiss
. Lay your head on his shoulder
. Rest your head on his chest and just listen
. Run your fingers through his hair
. Touch his arm every time you walk past him today
. Put your arm around him while you are standing together
. Wink at him across the room
. Blow him a kiss from across the room
. Smile at him until he asks why
. Write I love you on the bathroom mirror
. Draw a heart on the back of his hand
. Trace I love you on his back and let him guess
. Give him a kiss for every year you have been together
. Give him a slow dance with no music
. Pull him close and say nothing at all
. Sit in his lap for a minute
. Call him just to hear his voice
. Leave him a voice message that says I love you
. Tell him three things you are thankful for about him
. Tell him he is doing a good job
. Tell him you are on his side, no matter what
. Tell him you love your life with him
. Tell him you still get butterflies
. Tell him what makes him different from anyone else
. Tell him something you have never told him that you love
. Hold his face in your hands and smile at him
. Fall asleep holding his hand
. Stop what you are doing and go kiss him
. Forgive him for something small and tell him it is okay
. Say sorry first about something small
. Tell him he was right about something
. Tell him you love who you are when you are with him
. Tell him you hope for fifty more years`, `
compliment Give him a compliment out loud
listen Ask about his day and just listen
hand Hold his hand for a while
laugh Make him laugh
song Play him a song that makes you think of him
photo Show him a photo of you two that you love
dream Ask him what he is looking forward to
cuddle Cuddle up with him on the couch
show Let him pick what you watch tonight
greet Meet him at the door with a smile
. Put your phone away for a whole evening with him
. Ask him to tell you a story from when he was little
. Ask him what made him smile today
. Ask him what is on his mind, and don’t fix it, just listen
. Ask him what you could do more of
. Ask him what his perfect Saturday looks like
. Ask him about his hobby and really want to know
. Ask him to teach you something he is good at
. Ask his advice about something, and take it
. Ask him what song he would dance to with you
. Ask him where he would go if you could leave tomorrow
. Ask him what he was like in school
. Ask him who made him laugh the most growing up
. Ask him what he is proud of this year
. Ask him his favorite thing you two have ever done
. Laugh at his joke, even the old one
. Tell him a joke of your own
. Sing along loudly with him in the car
. Watch his show with him, all the way through
. Watch the sunset with him
. Look at the stars with him for a while
. Sit outside together with something warm to drink
. Sit next to him instead of across from him
. Eat dinner together at the table, no screens
. Eat dessert together with one spoon
. Play a board game or cards with him
. Let him win, and don’t tell him
. Play his favorite video game with him
. Do a puzzle together
. Look through old photos together
. Watch your wedding video or look at the pictures together
. Read something out loud to him
. Tell him about a dream you had
. Make up a silly nickname for him today
. Give him a high five for something ordinary
. Have a pillow fight
. Tickle him when he least expects it
. Make a funny face at him until he laughs
. Do your best impression of him, lovingly
. Take a silly photo together
. Take a photo of him that you think is handsome
. Make a photo of you two your phone background
. Wear something he likes on you
. Wear his hoodie and let him see it
. Dress up for him, even if you are staying home
. Go along on his errand just for the company
. Go to bed at the same time as him
. Stay in bed five extra minutes together
. Have breakfast together before the day starts
. Share your headphones and listen to one song together
. Plan a trip together, even a pretend one
. Make a list together of places you want to see
. Make a list together of movies to watch
. Ask him to pick the music tonight
. Let him talk about his favorite team or hobby
. Cheer for his team with him
. Say yes to something he has been wanting to do
. Let him have the last bite
. Give him the good pillow tonight
. Give him the remote and mean it
. Hold his hand in the car
. Hold his hand under the table
. Walk arm in arm with him
. Let him nap without interrupting
. Tell him about the best part of your day
. Tell him what you are looking forward to
. Thank him in front of someone else
. Introduce him to someone as your favorite person
. Remember something he said last week and ask about it
. Notice something new about him and say so
. Give him your full attention for ten minutes
. Tell him what you like about how he looks today`, `
note Hide a love note where he will find it
drink Bring him his favorite drink
rub Give him a shoulder rub
snack Surprise him with a snack he loves
dance Dance with him for one whole song
walk Go for a walk together
meal Make his favorite meal
list Write down three things you love about him and give it to him
brag Tell someone how great he is while he can hear it
. Put a note in his lunch
. Put a note in his wallet
. Put a note in his shoe
. Leave a sticky note on his steering wheel
. Leave a sticky note on his coffee cup
. Leave a little treat on his pillow
. Bring him breakfast in bed
. Bring him a cold drink while he is working outside
. Bring him a blanket without being asked
. Bring him home something small that made you think of him
. Make his coffee just the way he likes it
. Make him a cup of tea or cocoa at night
. Make him a sandwich and cut it the way he likes
. Bake him something sweet
. Pack him a lunch or a snack for tomorrow
. Pick up his favorite candy at the store
. Cook something new and let him be the judge
. Order in from his favorite place
. Set the table with candles for just the two of you
. Rub his feet while you watch something
. Rub his hands with lotion
. Scratch his back until he says stop
. Give him a head massage
. Run him a hot bath or warm up his towel
. Warm up his side of the bed
. Warm up the car for him
. Fill up his car with gas
. Clean out his car as a surprise
. Do one of his chores before he gets to it
. Wash and fold his favorite shirt
. Lay out his clothes for tomorrow
. Clear off his desk or his side of the dresser
. Take care of an errand he has been putting off
. Handle a phone call he does not want to make
. Give him an hour that is all his own
. Let him sleep in and keep the house quiet
. Charge his phone for him tonight
. Look for something he lost, and find it
. Fix or sew something of his
. Buy him new socks, the good ones
. Frame a photo of you two and put it where he will see it
. Write him a letter by hand
. Write him a poem, even a silly one
. Make him a playlist
. Make him a coupon for something he would love
. Make a small photo album or collage of you two
. Plan a date night from start to finish
. Plan an evening of his favorite things
. Take him out for ice cream
. Take him out for coffee or breakfast
. Have a picnic with him, even on the living room floor
. Build a blanket fort and watch a movie inside with him
. Go for a drive together with no plan
. Go somewhere you two went when you were dating
. Help him with a project he is working on
. Tell his family something wonderful about him
. Send a photo of him to someone and brag a little
. Buy him a card for no reason
. Leave a trail of little notes for him to follow
. Learn how to make something he loved as a kid`];
  const HIS = [`
he-love He told me he loves me
he-kiss He kissed me out of nowhere
he-hug He pulled me in for a hug
he-text He sent me a sweet message
he-miss He told me he missed me
he-hand He reached for my hand
he-dance He danced with me in the kitchen
he-proud He told me he is proud of me
he-look He looked at me that way
. He kissed me on the forehead
. He kissed me on the cheek
. He kissed my hand
. He kissed me goodbye
. He kissed me hello when he came home
. He kissed me goodnight
. He kissed me good morning
. He kissed my shoulder as he walked by
. He held me until I fell asleep
. He held me when I was upset
. He held my face and smiled at me
. He held my hand in the car
. He held my hand in the store
. He hugged me from behind
. He hugged me a little longer than usual
. He hugged me without saying a word
. He put his arm around me
. He put his hand on my back as we walked
. He let me lean on his shoulder
. He played with my hair
. He scooted closer to me on the couch
. He pulled me closer in his sleep
. He warmed up my cold feet
. He warmed up my hands
. He danced with me for a whole song
. He twirled me around
. He swept me off my feet, really
. He winked at me
. He blew me a kiss
. He smiled at me from across the room
. He caught my eye and I knew what he was thinking
. He could not stop looking at me
. He whispered something sweet to me
. He sang to me
. He called me just to hear my voice
. He called me by my special nickname
. He called me beautiful
. He called me his best friend
. He told me I am his favorite person
. He told me he is lucky to have me
. He told me he would marry me again
. He told me I am a good wife
. He told me I make him happy
. He told me he feels at home with me
. He told me he loves my laugh
. He told me he loves my smile
. He told me he loves my eyes
. He told me why he fell in love with me
. He told me he was thinking about me
. He told me he could not wait to come home
. He told me he believes in me
. He told me everything will be all right
. He told me we are a good team
. He told me I can do anything
. He told me what he admires about me
. He told me I was right
. He told me he is sorry, and he meant it
. He told me he is glad he found me
. He said I love you first
. He said I love you before he hung up
. He said good morning, beautiful
. He said goodnight and I love you
. He said something so sweet I had to write it down
. He sent me a heart
. He sent me a song
. He sent me a photo that made me smile
. He sent me a good morning message
. He sent me a message in the middle of his busy day
. He flirted with me
. He asked me out on a date
. He asked me to dance
. He made me blush
. He gave me butterflies
. He wiped away a tear
. He stopped what he was doing to kiss me
. He came looking for me just to be near me`, `
he-praise He gave me a compliment
he-pretty He told me I look beautiful
he-thanks He thanked me for something I do
he-laugh He made me laugh out loud
he-listen He asked about my day and really listened
he-brag He bragged about me to someone
he-memory He brought up a memory of us
he-photo He took a photo of us
he-notice He noticed something new about me
. He noticed my hair
. He noticed what I was wearing
. He noticed I was tired
. He noticed I was cold
. He noticed how hard I worked
. He noticed I was sad before I said anything
. He remembered something I told him a while ago
. He remembered a date that matters to us
. He remembered how I like it
. He remembered to ask how it went
. He put his phone away for me
. He turned off the game to talk to me
. He turned up our song
. He asked what I wanted to do tonight
. He asked what I think, and listened to it
. He asked how he could help
. He asked if I got home safe
. He asked if I needed anything from the store
. He asked me about something I love
. He listened to me without trying to fix it
. He listened to a very long story of mine
. He laughed at my joke
. He laughed with me until we could not breathe
. He told me a silly joke
. He did a funny voice for me
. He made up a silly song about me
. He made me smile on a hard day
. He made a face at me across the room
. He teased me in the sweetest way
. He let me pick the movie
. He let me pick the music in the car
. He let me have the last bite
. He let me have the good blanket
. He let me win
. He let me sleep on his shoulder
. He let me steal his hoodie
. He let me talk and talk
. He watched my show with me
. He stayed up late with me
. He stayed in bed a few extra minutes with me
. He went to bed when I did
. He went along on my errands
. He went for a walk with me
. He went shopping with me and was patient
. He waited for me before he started eating
. He waited for me before he watched the next one
. He saved me a seat
. He saved me the best piece
. He shared his dessert with me
. He shared his popcorn with me
. He sat outside with me
. He sat close to me when there was plenty of room
. He watched the sunset with me
. He showed me the stars
. He played a game with me
. He played his music for me
. He taught me something
. He asked me to teach him something
. He told me about his dream for us
. He told me about his day
. He told me something he had not told anyone
. He told someone I am the best thing in his life
. He stood up for me
. He took my side
. He was patient with me
. He was the first to make up
. He cheered me on
. He celebrated something small with me
. He complimented my cooking
. He tried something new because I love it
. He looked through old photos with me
. He talked with me about where we should go next
. He dressed up for me
. He wore the shirt I like on him
. He kept a promise`, `
he-chore He did a chore I was dreading
he-treat He brought me something I love
he-cook He made me something to eat
he-rest He took care of things so I could rest
he-rub He gave me a massage
he-note He left me a little note
he-plan He planned something for us
he-fix He fixed something for me
he-coffee He brought me a drink just how I like it
. He opened the door for me
. He opened a jar for me
. He carried something heavy for me
. He carried in all the groceries
. He carried my bag
. He gave me his jacket
. He gave me his umbrella
. He gave me his seat
. He gave me the bigger half
. He gave me a foot rub
. He gave me a shoulder rub
. He gave me time all to myself
. He gave me a gift for no reason
. He gave me flowers
. He picked me a flower
. He picked up dinner on the way home
. He picked up my favorite snack
. He picked me up so I did not have to walk
. He dropped me off right at the door
. He drove so I could relax
. He warmed up the car for me
. He filled up my car with gas
. He washed my car
. He scraped the ice off my windshield
. He made the bed
. He made me breakfast
. He made dinner
. He made me tea when I did not feel well
. He made something for me with his own hands
. He made me a playlist
. He did the dishes
. He did the laundry
. He folded the laundry
. He vacuumed or swept the floor
. He took out the trash without being asked
. He cleaned the kitchen
. He cleaned the bathroom
. He changed the sheets
. He went to the store for me
. He went out in the cold so I did not have to
. He got up so I could stay in bed
. He let me sleep in
. He tucked me in
. He put a blanket over me
. He ran me a hot bath
. He charged my phone for me
. He checked that the doors were locked for me
. He got the spider
. He got something down from the high shelf for me
. He found something I lost
. He fixed something around the house
. He built or put together something for me
. He helped me with my project
. He helped me cook
. He helped me get ready
. He helped me decide something hard
. He helped my family
. He took care of me when I was sick
. He took a worry off my list
. He took me out to eat
. He took me out for ice cream or coffee
. He took me somewhere special
. He took me for a drive
. He took care of the bills
. He surprised me
. He planned a date night
. He lit the candles
. He set up a cozy movie night for us
. He wrote me a card or a letter
. He brought me breakfast in bed
. He worked hard for us today
. He made me a game with a robot in it`];
  const read = (rows, side) => rows.map((text, row) => text.trim().split('\n').map((line, i) => { const at = line.indexOf(' '), id = line.slice(0, at); return {id:id === '.' ? `${side}${row}-${i}` : id, text:line.slice(at+1)}; }));
  // Mixed once and for all: a long stride through the list keeps like away from like, and the messages are dealt out evenly.
  const mix = list => { const n = list.length, gcd = (a, b) => b ? gcd(b, a%b) : a; let step = Math.round(n*.382); while (gcd(step, n) > 1) step++; return list.map((_, i) => list[i*step%n]); };
  const deal = (list, notes) => { const n = list.length+notes.length, out = []; let k = 0; for (let i = 0; i < n; i++) out.push(k < notes.length && i >= k*n/notes.length ? notes[k++] : list[i-k]); return out; };
  const [a, b, c] = read(HERS, 'hers').map(mix), hers = [deal(a, NOTES.map(([id, text, ...say]) => ({id, text, say}))), b, c], his = read(HIS, 'his').map(mix);
  return {hers, his};
})();
if (typeof module !== 'undefined') module.exports = workshopDeeds;
