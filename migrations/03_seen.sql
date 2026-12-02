-- Battles saved before the field guide already record which trainer saw each party.
WITH sightings AS (
    SELECT DISTINCT json_extract(player.value, '$.uid') AS trainer,
                    json_extract(unit.value, '$.species') AS species
    FROM battles,
         json_each(battles.data, '$.sides') player,
         json_each(battles.data, '$.sides') party,
         json_each(party.value, '$.team') unit
    WHERE json_extract(player.value, '$.uid') > 0
      AND json_extract(battles.data, '$.modern') IS NULL
),
journals AS (
    SELECT trainer, json_group_array(species) species
    FROM sightings GROUP BY trainer
)
UPDATE player_saves
SET expedition = json_set(expedition, '$.seen', json(journals.species))
FROM journals
WHERE player_saves.user_id = journals.trainer;
