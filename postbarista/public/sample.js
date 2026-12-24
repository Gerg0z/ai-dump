// The example café shown when the app runs without a server.
export const SAMPLE_WS = { name: 'Morning Shift Coffee', handle: 'morningshift.coffee', city: 'Riverside', voice: 'Warm, a little cheeky, like a barista who knows your order.' };
export const SAMPLE_LINE = 'New pumpkin latte, now on the menu';
const d = (photo, headline, instagram, facebook, tiktok) => ({ photo, headline, instagram, facebook, tiktok });
export const SAMPLE_PLAN = {
  hashtags: ['pumpkinlatte', 'morningshiftcoffee', 'riversidecoffee', 'coffeelovers', 'shoplocal'],
  launch: d('cappuccino', 'Pumpkin latte is here', 'It’s here. Our new pumpkin latte just landed on the menu 🎃 Come in and claim the first cozy one.', 'The pumpkin latte has officially joined the menu. We’ve been looking forward to this one all year. Pop in, try it, and tell us honestly: love at first sip?', 'POV: your café just put pumpkin latte on the menu.'),
  followups: [
    d('filter', 'Mornings, sorted', 'You bring the sleepy face, we’ll handle the rest ☕', 'What does your first coffee of the day look like? Black, milky, or please don’t talk to me yet? Tell us below.', 'The first coffee of the day hits different.'),
    d('croissant', 'Latte, meet croissant', 'Pumpkin latte in one hand, croissant in the other. That’s the whole plan.', 'Some pairings just work. Pumpkin latte and something flaky is one of them. What would you order alongside yours?', 'Name a better duo.'),
    d('cheers', 'Who owes you a coffee?', 'Tag them. We’ll be your witnesses 👀', 'We all have that one friend who owes us a coffee. Tag them here and call in the favour this week.', 'Send this to the friend who owes you a coffee.'),
    d('pour', 'Watch the pour', 'The best three seconds of our day, every single cup.', 'We pour a lot of these, and it still never gets old. Come sit at the bar and watch.', 'Wait for the heart.'),
    d('lounge', 'Stay a while', 'The good chair is waiting for you. No rush.', 'Today’s plan: a comfy seat, a warm cup, and nowhere to be. Bring a book or bring a friend.', 'Your sign to do nothing today.'),
    d('lattes', 'One more round?', 'Pumpkin latte count this week: be honest with us 🧡', 'Thank you for a lovely week. If you still haven’t tried the pumpkin latte, consider this your gentle nudge.', 'One last round?'),
  ],
};
