# Floor plans visitors can click {#floor-plans}
A floor plan is a drawing of the rooms. On your website it can be **clickable**: when a visitor points at a room, the room lights up and shows its name and size.

![web](plans-web-room) What we are going to make. 1: a lit-up room. 2: zoom in. 3: full screen

You will do three things: upload the drawing, let the website **find the rooms and read their names**, and check its work.

> tip: Do this on a computer with a mouse. The project must be [saved first](#project-save).

## Which file to use {#plan-file}
@index ai file; illustrator; cdr file; coreldraw; file from the designer
Your designer may send the same drawing as different files. Look at the last letters of the file name.

| File | What to do with it |
|---|---|
| **.jpg**, **.jpeg** or **.png** | Use this one. Upload it to the website. |
| **.pdf** | You can add it too, so visitors can download it. It must be under 2 MB. |
| **.ai** or **.cdr** | Do **not** upload it. Keep it safe on your computer. The designer needs it to change the drawing later. |

Did you get only an **.ai** or **.cdr** file? Send the designer this message: "Please send each floor plan as a JPG, at least 2400 pixels wide."

> tip: Ask for one picture of each apartment type, and one picture of the full floor.

## Step 1: Open the floor plan form {#plan-open}
@index floor plan; add a floor plan
1. Click **Projects** in the menu. Click the **pencil** of your project.
2. Scroll down to **Floor plans**, near the end.

![admin](plans-add-button) The Floor plans part of a project

3. Number **1**: click **Add floor plan**.

> careful: Did you change anything else on the project? Save it first, or those changes are lost.

## Step 2: Write the details {#plan-details}
@index unit type; floor range; position of a plan
![admin](plans-details) About this drawing

| Number | Box | Example |
|---|---|---|
| **1** | Title (must fill in) | `Type A` |
| **2** | Unit type | `A` |
| **3** | Floors | `1st to 9th floor` |
| **4** | Size | `1,250 sft` |
| **5** | Bedrooms | `3` |
| **6** | Bathrooms | `2` |
| **7** | Position | `1` shows first, `2` shows second |

## Step 3: Upload the drawing {#plan-upload}
@index upload a floor plan; pdf of a floor plan
![admin](plans-files) Choosing the files

1. Number **8**: choose the picture of the plan. It must be a picture (JPG, PNG or WebP), not a PDF.
2. Number **9**: if you have a PDF, choose it here. Visitors can download it. It can be up to 2 MB. You can skip this.
3. Number **10**: click **Add floor plan**.

> check: You see the message with a tick, and your drawing appears lower on the page.

## Step 4: Let the website find the rooms {#plan-find}
@index find rooms; automatic rooms; ai for floor plans; clickable room
The website can look at your drawing, mark the rooms, and read the names and sizes written in them. It is free, and it works inside your own browser.

![admin](plans-ready) 1: find the rooms. 2 and 3: draw by hand. 4: your plan

1. Number **1**: click **Find rooms**.
2. Wait. It can take **up to half a minute**. Do not close the page.

![admin](plans-found) The rooms are marked

3. Number **1**: this line tells you how many rooms were found, and how many names were read.
4. Number **2**: every room now has an orange box. Look at the whole plan. Is every room marked?
5. Number **3**: the names it could read are already filled in.

It also marks parking, driveways and stairs on a ground floor plan.

> careful: The website is good at this, but not perfect. It may miss a room, cut one room in two, or mark something that is not a room. Always look at every box. The next steps show how to fix them.

## Step 5: Check every name and size {#plan-name}
@index name a room; room size; remove areas without a name; read names from a floor plan
![admin](plans-name) Checking a room

1. Number **1**: click a room on the plan. It turns blue.
2. Number **2**: is the name right? If it is empty or wrong, type it, such as `Bed 1`. You can also pick one from the list that opens.
3. Number **3**: is the size right? If it is empty, type it, such as `12' x 14'`, or leave it empty.
4. Do the same for every room.

What the website cannot read well, it leaves **empty**. Small or blurred letters are hard to read. If two rooms have the same name, add a number, such as `Bath 1` and `Bath 2`.

Is a box not needed? Number **4**: click its red bin. To remove all the boxes that have no name in one go, click **Remove … without a name** above the list. You only see it when a name is missing.

> tip: Did you type some names first? **Find rooms** never changes what you typed.

> careful: Every box must have a name, or the plan cannot be saved.

## One room was cut in two {#plan-join}
@index join two boxes; undo on a floor plan
![admin](plans-join) Making one room from two boxes

1. Number **1**: click the first box. It turns blue.
2. Number **2**: click **Join**.
3. Click the second box, next to the first.

![admin](plans-joined) 1: Undo. 2: the two boxes are now one

Was that wrong? Number **1**: click **Undo**. It takes back the last **Find rooms**, **Join** or **remove**.

## A room was missed: draw it {#plan-rectangle}
@index draw rectangle; draw a room
Is one box around two rooms? Click its red bin first. Then draw each room.

![admin](plans-drag) The blue box while you drag

1. Number **1**: click **Draw rectangle**. The button turns black.
2. Put the mouse on **one corner** of the room.
3. Press the left mouse button and **keep it pressed**.
4. Move to the **opposite corner**. A blue box grows.
5. Let go of the button. Then type the name.

## A room that is not a simple box {#plan-shape}
@index draw shape; L-shaped room
Some rooms are L-shaped. Use **Draw shape** for them.

![admin](plans-shape) Drawing corner by corner

1. Number **1**: click **Draw shape**.
2. Number **2**: click on **each corner** of the room, one after another, going around it.
3. Number **3**: click **Finish shape**. Then type the name.

Made a mistake? Click **Cancel shape** and start again.

## Make a box fit better {#plan-adjust}
@index move a corner; fix a room box
![admin](plans-corner) 1: a white dot on a corner

1. Click the box. White dots appear on its corners.
2. Number **1**: press a dot, drag it to the right place, and let go.

## Step 6: Save and check {#plan-save}
@index save a floor plan
![admin](plans-saved) The buttons at the bottom of the page

1. Number **1**: click **Save changes**.
2. Number **3**: wait for this message.
3. Number **2**: click **View on website**. Scroll down to **Floor plans**.
4. Point at every room. Does the right room light up? Is the name right?

On a phone, visitors tap a room instead.

![web-phone](plans-web-phone) The same plan on a phone

## A full-floor plan that opens each apartment {#plan-full-floor}
@index full floor plan; typical floor; link two plans; opens another plan
Many buildings have two or more apartments on one floor. You can show the **whole floor** first. A click on an apartment then opens its own plan.

1. First add a plan for **each apartment** (Type A, Type B), as in the steps above. Give them positions `2` and `3`.
2. Add one more plan with the title `Full floor` and position `1`. Upload the full-floor drawing.
3. Do not use **Find rooms** here. Click **Draw rectangle** and draw one big box around the **whole** of apartment Type A.

![admin](plans-link) Joining the full floor to the Type A plan

4. Number **1**: the box around the apartment.
5. Number **2**: type its name, `Type A`, and its size.
6. Number **3**: open this list and choose **Opens Type A**.
7. Do the same for Type B, and choose **Opens Type B**.
8. Click **Save changes**.

Now check the website.

![web](plans-web-floor) 1: buttons for each plan. 2: the apartment lights up

![web](plans-web-opened) 1: after the click, the Type A plan is open. 2: now each room lights up

## Change or delete a floor plan {#plan-change}
@index change a floor plan; delete a floor plan; replace a drawing
![admin](plans-list) All the floor plans of one project

1. Open the project and scroll to **Floor plans**.
2. Click the plan you want. Change it and click **Save changes**.
3. To remove it, click **Delete plan** at the bottom of its page.

![admin](plans-delete) 1: click Delete if you are sure

> tip: If you replace the drawing with a new one, check every box again. The rooms may not be in the same place.
