# Output Generation Specification

## Purpose

Describes what each output type is built from, a selected chat answer or the project's sources, when a type can be used, how the user sets this for a type they create, and what evidence a generated output cites.

## Requirements

### Requirement: Every output type says what it is built from
Each output type SHALL be one of two kinds: built from a selected chat answer, or built from the project's sources. The list of types the workspace receives SHALL give the kind of every type. Presentation and Summary SHALL be built from the sources. Email SHALL be built from a chat answer.

#### Scenario: The built-in types
- **WHEN** the workspace loads the output types of a project
- **THEN** Presentation and Summary are marked as built from the sources
- **AND** Email is marked as built from a chat answer

#### Scenario: A type created before this change
- **WHEN** a project has a type the user created before this change
- **THEN** that type is marked as built from a chat answer and generates as it did before

#### Scenario: The tile shows the kind
- **WHEN** the user looks at the output tiles
- **THEN** each tile says whether it uses the sources or a chat answer

### Requirement: A sources type can be used without chat
The workspace SHALL let the user generate from a sources type as soon as the project has at least one source, with or without a conversation. It SHALL NOT let the user generate from any type while the project has no source.

#### Scenario: Sources but no conversation yet
- **WHEN** the project has one source and the user has asked nothing
- **THEN** the Summary and Presentation tiles can be picked
- **AND** the Email tile is locked, and the column says that it needs a chat answer

#### Scenario: No sources
- **WHEN** the project has no source
- **THEN** every tile is locked and the column says to add a source

#### Scenario: A request for a project with no source
- **WHEN** a sources output is requested for a project with no source
- **THEN** the request is refused with a message that says to add a source
- **AND** nothing is saved

### Requirement: A chat type needs a selected answer
A type built from a chat answer SHALL be generated from the conversation that ends at the selected answer, as before this change. Without a selected answer the workspace SHALL keep its tile locked and the server SHALL refuse the request.

#### Scenario: Email from a selected answer
- **WHEN** the user selects an answer and picks Email
- **THEN** the email is built from the conversation up to that answer and is saved against it

#### Scenario: A request with no answer
- **WHEN** a chat type is requested without a chat answer
- **THEN** the request is refused with the message "Select a chat answer first."
- **AND** nothing is saved

### Requirement: A sources output reads the project's sources and not the chat
A sources output SHALL be built from the sources that are in the project at the time of the request, all of them, and from nothing else. The conversation SHALL NOT be sent to the model, and a selected answer SHALL make no difference. The saved output SHALL NOT be linked to a chat answer.

#### Scenario: A selected answer is ignored
- **WHEN** the chat has discussed only one of three sources and the user picks Summary
- **THEN** the summary covers all three sources
- **AND** the saved output is not linked to the selected answer

#### Scenario: After the conversation is cleared
- **WHEN** the user clears the conversation and picks Presentation
- **THEN** the presentation is generated from the sources

#### Scenario: A removed source
- **WHEN** the user removes a source and then picks Summary
- **THEN** the summary reads nothing from the removed source

#### Scenario: Another project
- **WHEN** a sources output is generated in one project
- **THEN** no text from a source of any other project is read or cited

### Requirement: Long sources are read as passages spread across every source
One sources output SHALL send the model at most 60 passages of up to 1,000 characters each. When the sources fit within that limit, all of their text SHALL be read. Otherwise the passages SHALL come from every source, from the start to the end of each, with more of them from a longer source than from a shorter one. How much is read SHALL NOT depend on the chat's chunking settings.

#### Scenario: The chat's chunk size is small
- **WHEN** the project's chat settings use the smallest chunk size and the sources fit within the limit
- **THEN** the whole text of every source is read, as with any other chunk size

#### Scenario: Sources within the limit
- **WHEN** the project's sources make at most 60 passages
- **THEN** the whole text of every source is read

#### Scenario: A source stored as many short parts
- **WHEN** the project has a table of many short rows and a much longer plain document, and together they are over the limit
- **THEN** the document gets more of the passages than the table

#### Scenario: Sources over the limit
- **WHEN** the project has one short source and two long ones that together are over the limit
- **THEN** the passages that are read come from all three sources
- **AND** in each long source they come from its beginning, its middle and its end

### Requirement: A sources output cites only what was read for it
A sources output SHALL cite only passages read for that request. Each citation SHALL keep the source, its locator, the start and end positions and the passage, and the passage SHALL be the exact text of the source between those positions. An output whose references cannot be checked, or that the sources do not support, SHALL NOT be saved.

#### Scenario: Follow a reference
- **WHEN** the user picks a reference number in a summary built from the sources
- **THEN** the source text window opens with the cited passage highlighted

#### Scenario: A reference that was not read
- **WHEN** the model returns a reference number that is not among the passages read
- **THEN** the request fails with an error and no output is saved

#### Scenario: The model call fails
- **WHEN** the model cannot be reached while a sources output is generated
- **THEN** the workspace shows the error and no output is saved

### Requirement: The user sets the kind of a type they create
The form for a new output type SHALL have a control labelled "Needs a chat answer". The drafting agent SHALL suggest its value together with the name and the instructions, and the user SHALL be able to change it before saving. The saved type SHALL keep the value. A type saved without a value SHALL be built from a chat answer.

#### Scenario: A type built from the sources
- **WHEN** the user drafts a type, leaves "Needs a chat answer" off and saves it
- **THEN** the new tile can be picked without a conversation and generates from the sources

#### Scenario: A type built from a chat answer
- **WHEN** the user turns "Needs a chat answer" on and saves the type
- **THEN** the new tile is locked until an answer is selected and generates from that answer

#### Scenario: After a reload
- **WHEN** the user reloads the workspace
- **THEN** each type they created still has the kind it was saved with
