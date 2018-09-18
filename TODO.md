# CAUSE ToDo list:

## Frontend/HTML
- Add option for custom queries in coderinfo webinterface

## Backend/NodeJS
- Add option for custom queries using querystring
- Add proper user/permission management
- Create/use separate index for users, instead of managing them based on content
- Put configuration for NodeJS and frontend in separate JSON file
- Check coderID input and provide proper errors when new IDs contain whitespaces
and/or capital letters
- Create database initialization script, checking for existence of document
and survey indices, and creating them when necessary.


## Actor sentiment
- Nested documents for each actor in an article
  - actorId
  - sentences [array]
  - first mention (absolute)
  - first mention (relative)
  - number of occurences (= length of sentences array)
  - subject/object [array]
  - number of subject occurences
  - number of object occurences
  - average subject sentiment
  - average object sentiment
  - average overall sentiment
- Once the analyses are done, the document is expanded with the following
  - sentiment [array]


- Todo:
  - Check ES highlighter performance for all search structures used for actors
  - Implement more specified actor filtering for parties
  - Check use of first hit when multiple highlights in a single sentence
  - Create database structure for storing data
  - Write script for writeback to database
  - Set up optimization script for SVM (all parameters!) and run on fast server
  - Check optimization options for NB classification.


- Actor sentiment coding workflow:
  - Select validate computer codes, and then computerCodes.actors
  - If for whatever reason you want to code sentiment for a specific actor,
provide an actorId
  - Otherwise leave value field empty
  - Provide another (sentiment) survey in the coding url, along with a new
parameter indicating that the interface should show an actor sentence, instead
of the whole text
  -
