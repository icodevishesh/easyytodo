I have created an apify api to fetch jobs across google. Now create a simple page and add option to write inputs like:
    const input = {
      queries: ["React Developer, Full Stack Developer"],
      locations: ["Delhi, Noida, Gurgaon, Gurugram, Pune, Hyderabad", "Banglore", "Remote"],
      country: "in",
    };
and option to save preferences so user does not need to enter the same input every time.

after response recieved, show it in table with only useful data, and apply link from source.

- use pagination (5 at a time)
- applied job should be directly added to apply job page.
