<?php
return json_decode(file_get_contents(__DIR__.'/products.json'), true, flags: JSON_THROW_ON_ERROR);
