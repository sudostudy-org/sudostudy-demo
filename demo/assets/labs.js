// The demo's five Python labs. Each one teaches one idea that nearly every intro Python course covers,
// shows a worked example on a different problem, shows one common mistake, then gives a task.
// Checks are Python run against the student's code after it runs. There are no stored solutions:
// a check only describes what correct code must do. Original wording throughout.

export const pythonLabs = [
  {
    id: "variables",
    title: "Variables and printing",
    topic: "Store values in variables, do math with them and print the result.",
    minutes: 5,
    lesson: [
      "A variable is a name that holds a value. You make one with =, which means \"store this\", not \"is equal to\".",
      "Once a value has a name, you can use the name in math. Python works out the right side of = first, then stores the answer.",
      "print() shows values in the output. Put a comma between items and Python adds a space between them.",
    ],
    example: {
      code: `width = 4\nheight = 3\narea = width * height\nprint("Area:", area)`,
      notes: [
        ["width = 4", "Stores 4 in a variable named width."],
        ["area = width * height", "Python looks up both values, multiplies them (4 * 3) and stores 12 in area."],
        ['print("Area:", area)', "Prints the text, a space, then the value of area."],
      ],
    },
    mistake: {
      code: `width = 4\nheight = 3\narea = width * height\nprint("Area: area")`,
      why: "Anything inside quotes is printed exactly as typed, so Python prints the word area, not its value. Put the variable outside the quotes.",
    },
    task: "A phone starts at 80 percent battery and uses 35 percent. Make three variables: battery set to 80, used set to 35, and left, which Python works out as battery minus used. Then print Battery left: followed by the value of left.",
    starter: `# Make battery, used and left here\n\n`,
    hints: [
      "Start with two lines: battery = 80 and used = 35.",
      "Let Python do the math: left = battery - used",
      'Print the label in quotes and the variable after a comma: print("Battery left:", left)',
    ],
    checks: `
lines = [l.strip() for l in out.splitlines()]
check(ns.get("battery") == 80, "battery is set to 80", "Make a variable named battery and set it to 80. Names must match exactly, in lowercase.")
check(ns.get("used") == 35, "used is set to 35", "Make a variable named used and set it to 35.")
check("left" in ns and ns.get("left") == 45 and "-" in src, "left is worked out as battery - used", "Set left = battery - used so Python does the subtraction, instead of typing 45.")
check("Battery left: 45" in lines, "Prints Battery left: 45", 'Print the label and the variable: print("Battery left:", left)')
`,
  },
  {
    id: "conditionals",
    title: "If and else",
    topic: "Make your program choose between two paths.",
    minutes: 6,
    lesson: [
      "An if statement runs a block of code only when a condition is True. Conditions compare values: < less than, > greater than, >= at least, <= at most, == equal to.",
      "else runs when the condition is False. Every if and else line ends with a colon, and the code that belongs to it is indented by four spaces.",
      "Test the edge. If 60 is a pass, try 59 and 60 to make sure each lands on the right side.",
    ],
    example: {
      code: `temp = 45\nif temp < 50:\n    print("Bring a coat")\nelse:\n    print("No coat needed")`,
      notes: [
        ["if temp < 50:", "Asks whether 45 is less than 50. It is, so the indented line under it runs."],
        ['    print("Bring a coat")', "Indented, so it belongs to the if."],
        ["else:", "Only runs when the condition was False. Here it is skipped."],
      ],
    },
    mistake: {
      code: `temp = 45\nif temp < 50\n    print("Bring a coat")`,
      why: "The if line is missing its colon, so Python stops with a SyntaxError before running anything. The error points at the line to fix.",
    },
    task: "Keep score = 72 as the first line. Print Pass if score is 60 or more, otherwise print Try again. The checker will also test your code with other scores, including 60 and 59.",
    starter: `score = 72\n\n# Print Pass if score is 60 or more, otherwise Try again\n`,
    hints: [
      "You need if score ... : and else: lines, each ending with a colon.",
      "\"60 or more\" is >= 60. Using > 60 would fail a score of exactly 60.",
      'Indent each print four spaces: under if, print("Pass"); under else, print("Try again").',
    ],
    checks: `
import re
has = re.search(r"^score\\s*=", src, re.M) is not None
check(has, "The first line sets score", "Keep score = 72 at the top. The checker changes that number to test your code.")
if has:
    for n, want in [(72, "Pass"), (60, "Pass"), (59, "Try again")]:
        _, o, e = rerun(re.sub(r"^score\\s*=.*$", "score = " + str(n), src, count=1, flags=re.M))
        got = o.strip()
        tip = " 60 counts as a pass, so compare with >=." if n == 60 else ""
        check(e is None and got == want, f"score = {n} prints {want}", f"With score = {n} your code printed {got!r}." + tip)
`,
  },
  {
    id: "loops",
    title: "For loops",
    topic: "Repeat code without copying it.",
    minutes: 6,
    lesson: [
      "A for loop runs the same indented block once for each value. range(1, 4) gives 1, 2 and 3: it starts at the first number and stops before the second.",
      "The loop variable (often i) holds the current value, so each pass can print or calculate something different.",
      "If you find yourself copying a line and changing one number, a loop can do it for you.",
    ],
    example: {
      code: `for i in range(1, 4):\n    print(i, "squared is", i * i)`,
      notes: [
        ["for i in range(1, 4):", "i takes the values 1, 2 and 3, one per pass. 4 is not included."],
        ['    print(i, "squared is", i * i)', "Runs three times, each time with the current i."],
      ],
    },
    mistake: {
      code: `for i in range(1, 3):\n    print(i, "squared is", i * i)`,
      why: "range stops before the second number, so range(1, 3) only gives 1 and 2. To include 3, the stop has to be 4.",
    },
    task: "Use a loop to print the 7 times table from 7 x 1 = 7 down to 7 x 10 = 70, one line each, in that exact format.",
    starter: `# Print the 7 times table from 7 x 1 to 7 x 10\n`,
    hints: [
      "You want i to go from 1 to 10, so the stop must be 11: for i in range(1, 11):",
      'print adds a space between items, so print(7, "x", i, "=", ...) gives 7 x 1 = ...',
      "The answer on each line is 7 * i.",
    ],
    checks: `
import re
lines = [l.strip() for l in out.splitlines() if l.strip()]
want = [f"7 x {i} = {7 * i}" for i in range(1, 11)]
check(re.search(r"\\b(for|while)\\b", src), "Uses a loop", "Write a for loop instead of ten print lines.")
check(lines[:1] == want[:1], "Starts with 7 x 1 = 7", "Your first line was " + (repr(lines[0]) if lines else "empty") + ". Start the range at 1.")
check(lines[-1:] == want[-1:], "Ends with 7 x 10 = 70", "Your last line was " + (repr(lines[-1]) if lines else "empty") + ". range stops before its second number.")
check(lines == want, "Prints all ten lines in order", "Print exactly ten lines in the format 7 x 1 = 7.")
`,
  },
  {
    id: "functions",
    title: "Functions",
    topic: "Name a piece of code so you can reuse it with different inputs.",
    minutes: 7,
    lesson: [
      "def makes a function. The names in brackets are parameters: they hold whatever values are passed in when the function is called.",
      "return sends a value back to the code that called the function. print only shows it, so the caller gets nothing it can use.",
      "Write the function once, then call it as many times as you like with different inputs.",
    ],
    example: {
      code: `def area(width, height):\n    return width * height\n\nprint(area(4, 3))\nprint(area(10, 2))`,
      notes: [
        ["def area(width, height):", "Defines a function named area with two parameters."],
        ["    return width * height", "Sends the product back to whoever called it."],
        ["print(area(4, 3))", "Calls area with width 4 and height 3, then prints the 12 it returns."],
      ],
    },
    mistake: {
      code: `def area(width, height):\n    print(width * height)\n\nprint(area(4, 3))`,
      why: "The function prints 12 but returns nothing, so the outer print shows None. Use return to hand the answer back.",
    },
    task: "Write a function to_fahrenheit(c) that returns the temperature c (in Celsius) converted to Fahrenheit. The formula is c * 9 / 5 + 32.",
    starter: `def to_fahrenheit(c):\n    # return the temperature in Fahrenheit\n    pass\n\nprint(to_fahrenheit(100))\n`,
    hints: [
      "Replace pass with a return line.",
      "return c * 9 / 5 + 32",
      "Use the parameter c, not a fixed number, so it works for any temperature.",
    ],
    checks: `
f = ns.get("to_fahrenheit")
check(callable(f), "Defines to_fahrenheit", "Keep the line def to_fahrenheit(c): with that exact name.")
if callable(f):
    r = call(f, 100)
    check(r is not None, "Returns a value", "Your function returned None. Use return, not print.")
    for c, want in [(0, 32), (100, 212), (-40, -40), (37, 98.6)]:
        got = call(f, c)
        ok = isinstance(got, (int, float)) and abs(got - want) < 0.01
        check(ok, f"to_fahrenheit({c}) returns {want}", f"to_fahrenheit({c}) returned {got!r}.")
`,
  },
  {
    id: "lists",
    title: "Lists",
    topic: "Keep many values in one variable and loop over them.",
    minutes: 7,
    lesson: [
      "A list holds many values in order, inside square brackets: scores = [50, 60, 90].",
      "for item in my_list: visits each value in turn. len(my_list) tells you how many there are.",
      "To count or add things up, start a variable at 0 before the loop and change it inside the loop.",
    ],
    example: {
      code: `prices = [3, 8, 5]\ntotal = 0\nfor p in prices:\n    total = total + p\nprint("Total:", total)`,
      notes: [
        ["total = 0", "Starts the running total before the loop, so it isn't reset each pass."],
        ["for p in prices:", "p is 3, then 8, then 5."],
        ["    total = total + p", "Adds the current price to the total: 3, then 11, then 16."],
      ],
    },
    mistake: {
      code: `prices = [3, 8, 5]\nfor p in prices:\n    total = 0\n    total = total + p\nprint("Total:", total)`,
      why: "total = 0 is inside the loop, so the total resets on every pass and only the last price (5) is left.",
    },
    task: "Write a function count_passing(scores) that returns how many scores in the list are 60 or more. An empty list has 0 passing scores.",
    starter: `def count_passing(scores):\n    # count the scores that are 60 or more\n    pass\n\nprint(count_passing([50, 60, 90]))\n`,
    hints: [
      "Start a counter at 0 before the loop, then loop with for s in scores:",
      "Inside the loop, if s >= 60: add 1 to the counter.",
      "After the loop, not inside it, return the counter.",
    ],
    checks: `
f = ns.get("count_passing")
check(callable(f), "Defines count_passing", "Keep the line def count_passing(scores): with that exact name.")
if callable(f):
    for scores, want in [([50, 60, 90], 2), ([], 0), ([59, 12], 0), ([100, 75, 60, 61], 4)]:
        got = call(f, list(scores))
        check(got == want, f"count_passing({scores}) returns {want}", f"count_passing({scores}) returned {got!r}." + (" Is your return inside the loop?" if got == 1 and want > 1 else ""))
`,
  },
];

/** Plain-language help for the error types students hit most. */
export const errorHelp = {
  SyntaxError: "Python couldn't read this line. Look for a missing colon, bracket or quote.",
  IndentationError: "The spaces at the start of a line don't line up. Code under if, for or def needs four spaces.",
  NameError: "Python doesn't know that name. Check the spelling, and set the variable before you use it.",
  TypeError: "A value was used the wrong way, like adding text to a number.",
  ZeroDivisionError: "The code divided by zero.",
  IndexError: "The code asked for a list position that doesn't exist. Positions start at 0.",
  TimeLimit: "",
};
