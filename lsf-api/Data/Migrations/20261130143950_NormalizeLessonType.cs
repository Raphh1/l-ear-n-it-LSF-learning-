using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace LsfApi.Data.Migrations
{
    /// <inheritdoc />
    public partial class NormalizeLessonType : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AlterColumn<string>(
                name: "LessonType",
                table: "Lessons",
                type: "text",
                nullable: false,
                defaultValue: "signs",
                oldClrType: typeof(string),
                oldType: "text");

            // AddPhrases avait ajouté la colonne avec le défaut '' : les leçons d'avant sont des leçons de signes.
            migrationBuilder.Sql(
                """UPDATE "Lessons" SET "LessonType" = 'signs' WHERE "LessonType" IS NULL OR "LessonType" = '';""");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AlterColumn<string>(
                name: "LessonType",
                table: "Lessons",
                type: "text",
                nullable: false,
                defaultValue: "",
                oldClrType: typeof(string),
                oldType: "text",
                oldDefaultValue: "signs");
        }
    }
}
