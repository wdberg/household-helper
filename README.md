# Household Helper

A gluten-free-friendly weekly meal planner, family calendar, chore list and shopping list that installs as an app on iPhone and Android.

Open https://wdberg.github.io/household-helper/ on your phone:

- **iPhone:** Safari → Share → Add to Home Screen
- **Android:** Chrome → Install app

## What's in it

- **Colours:** tap 🎨 Colours at the top to choose a colour scheme (Garden green, Ocean blue, Sunset orange, Berry pink, Lavender, Teal, Slate grey) or your own colour, and Auto, Light or Dark. Saved on each phone.

- **Our diet:** family-wide tick boxes under the sign-in bar: **Gluten free**, **Nut free**, **Vegetarian** and **Pescatarian**. Vegetarian or Pescatarian swaps meat dinners for ones that fit (including 11 vegetarian and pescatarian dinners) and filters recipes, ideas, lunchboxes and meal prep. Gluten free off hides GF labels and buys regular bread, pasta and wraps; Nut free on leaves out recipes and ideas with nuts (dinners with nuts are swapped for nut-free ones) and swaps peanut butter for a seed spread. They apply to breakfast, lunch, dinner, lunchboxes, recipes, shopping lists and reminders. Our own recipes have no way to be checked, so they're marked "check GF" until the gluten-free note is filled in.

- **This week:** dinners, breakfasts and lunches for each day, with full recipes, and who's cooking.
- **Calendar:** week and month views showing who cooks each night, the chores due each day, and events. Each person has their own shopping list for the week, and ticking chores earns stars.
- **Pantry:** what's in the fridge, freezer and pantry with use-by dates. Items close to their date are flagged on This week and the calendar, with recipe ideas to use them up, and anything running out can go straight onto a shopping list. **What can I cook?** suggests recipes from what's in the pantry, favouring ones that use up food about to go off.
- **Breakfast, lunch & snacks:** ideas and recipes, plus a school-week lunchbox plan for each child (main, fruit or veg, snack, extra), with gluten-free ideas, a nut-free school setting that flags nuts, copy last week, and one tap to add it all to the shopping list.
- **Meal prep:** choose Saturday or Sunday, 2 or 3 batch-cook meals and an optional snack for the week ahead, each with its recipe and a Swap button; add the ingredients to the shopping list in one tap, tick dishes off as they're cooked, and see the prep day on This week.
- **Chores:** an editable chore list (daily, weekly, fortnightly, monthly or once), assigned to one person, anyone, or taking turns.
- **Family & sign in:** family members, the usual cook for each night, and the family account.
- Recipes, costs and online shopping, specials watchlist, household items.

## Family accounts

Everyone gets their own login and belongs to one family:

1. One adult opens **Family & sign in** → **Start a new family**. They become the family's owner.
2. They add everyone in the house under **Everyone in the house**.
3. Under **Invite someone** they choose Adult or Kid, create a 6-character code and tap **Share invite**. A code works for 7 days, for any number of people.
4. Others open the invite link, install the app, and tap **Join my family**. The code is filled in for them.

Roles: the **owner** can do everything, including changing roles (another adult can be made an owner too), resetting passwords and deleting the family; **adults** can change everything and invite people; **kids** can see everything, tick chores and use shopping lists.

Each person can change their password, sign out, or delete their login. The owner can delete the whole family and all its data. The app has step-by-step instructions and a privacy notice on the Family & sign in tab.

Each person can switch on a **daily reminder** on their phone (Family & sign in → Reminders on this phone): one notification at a chosen time with who's cooking and tonight's dinner, their chores, food to use up and tomorrow's lunchboxes. It's sent by the `send-reminders` Edge Function every 15 minutes (`supabase/functions/send-reminders`, set up in `supabase/reminders.sql`).

Data is stored in the `household-helper` Supabase project (Sydney). Row-level security means only members of a family can read its data, and only owners and adults can change most of it. The database setup is in `supabase/family_members_and_invites.sql`, then `supabase/family_password_reset.sql`.
