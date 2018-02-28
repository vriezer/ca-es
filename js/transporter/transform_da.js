function transform(msg) {
  // ERRO[3417] Can't unmarshal document (invalid character '"' in literal null (expecting 'u'))  file="da_merged.json"

  data = msg.data; // Saving message data as temporary object
  delete msg.data; // Removing the original data object for total remapping
  msg.data = {}; // Creating a new data object for the update mapping
  msg.data.doctype = data.Source;
  msg.data.publication_date = data.PublishDate;
  msg.data.text = data.BodyText;
  msg.data.category = data.Section.Id +"|"+data.Section.Name;
  msg.data.teaser = data.Lead;
  msg.data.preteaser = data.preteaser;
  msg.data.title = data.Heading;
  msg.data.subtitle = data.SubHeading ;
  msg.data.byline = data.Authors[0]; // Setting only the first author as byline, others (when present) can be found in the misc object
  msg.data.misc = {
    "captions": data.Captions,
    "internalid": data.ArticleId,
    "page": data.PageIds,
    "pdfurl": data.ArticleUrl,
    "wordcount": data.Wordcount,
    "section" : data.Section,
    "authors" : data.Authors,
    "paragraph" : data.Paragraph
  };
  msg.data.country = "dk"; // Setting the required country variable
  msg.ns = "doc"; // Setting namespace to _type "doc" for ES
  delete data; // Cleaning up temporary data variable
  return msg
}
