ALTER TABLE `Turno` ADD COLUMN `fecha` DATE NULL;
UPDATE `Turno` SET `fecha` = DATE(DATE_SUB(`creadoEn`, INTERVAL 3 HOUR));
ALTER TABLE `Turno` MODIFY `fecha` DATE NOT NULL;
CREATE UNIQUE INDEX `Turno_sucursalId_fecha_numero_key` ON `Turno`(`sucursalId`, `fecha`, `numero`);