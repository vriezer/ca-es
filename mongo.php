<?php
header('Content-Type: text/html; charset=utf-8');
$db = 'article_test.posts';
$manager = new MongoDB\Driver\Manager("mongodb://localhost:27017");
if (isset($_GET['coder']) )
{
$coder_id = $_GET['coder'];
$n=1;
$irchance = rand(0,1);
//echo $n;
//echo $irchance;
//This block is used when no intercoder reliability test is done

// Default query to get non-coded texts
$query = new MongoDB\Driver\Query(array('coded' => 0, 'reliability' => array( '$ne' => 1)));
$cursor = $manager->executeQuery($db, $query);
$array = $cursor->toArray();
$length = count($array)-1;
if ($irchance == $n || $length == -1) {
	// This is used to conduct intercoder reliability tests
	// Query used for serving reliability test texts to coders that have not coded them
	$query = new MongoDB\Driver\Query(array('reliability' => 1, 'done_by' => array( '$ne' => $coder_id )));
	$cursor = $manager->executeQuery($db, $query);
	$array = $cursor->toArray();
	$length = count($array)-1;
		// This if statement is used when all IR texts have already been coded, but an IR text has been assigned		
		if ($length == -1) {
//			echo "This is a regular text";
			$query = new MongoDB\Driver\Query(array('coded' => 0, 'reliability' => array( '$ne' => 1)));
			$cursor = $manager->executeQuery($db, $query);
			$array = $cursor->toArray();
			$length = count($array)-1;
			if ($length == -1) {
				echo "You are all done, no more text coding :D";
			} 
		}
}
// Use this to output a single, semi-random text from $query
$rand = rand(0,$length);
$id = $array[$rand]->contentid; 
//$id = $array[$rand]->uuid; 
echo $id." \n ";
echo "<h3>".$array[$rand]->headline."</h3><br><p style='font-style:italic;'>".$array[$rand]->intro."</p><br><p>".$array[$rand]->story."</p>"; 


// Use this to return the entire result of $query
//foreach ($cursor as $entry) {
//    echo $entry->story; 
//    echo "<br><br><br>";
//}  
} elseif (isset($_POST['docid']) )
{
$coder_id = $_POST['coder'];
$doc_id = $_POST['docid'];

// This block is for writeback to MongoDB when an article has been coded. Setting both a 'coded' dummy and coder id
          $insRec       = new MongoDB\Driver\BulkWrite;

          
$insRec->update(['contentid'=>$doc_id],['$set' =>['coded' =>1],'$addToSet' => array("done_by" => $coder_id)], ['multi' => false, 'upsert' => false]);

$writeConcern = new MongoDB\Driver\WriteConcern(MongoDB\Driver\WriteConcern::MAJORITY, 1000);
 $result       = $manager->executeBulkWrite($db, $insRec, $writeConcern);

echo 1; 
}
exit;
?>



Notes:

In order to allow for (random) intercoder reliability tests the following is necessary:

- As all coders need to code the same articles, the articles that should be used for intercoder reliability tests should be marked in advance (either random or by the user)
- Use multi-key indexes for the "coded_by" variable, to allow checking if all coders have coded the article in question
- Use a rand() in combination with a fixed number to determine how often IR texts occur (i.e. rand(0,9) with a fixed number in range would result in a 1/10 chance of IR texts)
- Whenever a new coder becomes part of the team, drop the rand() approach above. Instead, prioritize intercoder reliability texts by first checking if the coder has any outstanding IR texts before resorting to regular coding.
