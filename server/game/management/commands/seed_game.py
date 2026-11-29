import json
from pathlib import Path

from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from game.models import Location, Mission, Question, Answer


class Command(BaseCommand):
    help = "Seed the initial educational game content."

    def handle(self, *args, **options):
        file_path = (
            Path(__file__).resolve().parents[2]
            / "data"
            / "educational_content.json"
        )

        try:
            with file_path.open(encoding="utf-8") as file:
                content = json.load(file)
        except (OSError, json.JSONDecodeError) as error:
            raise CommandError(str(error))

        self.validate_content(content)

        counts = {
            "locations": 0,
            "missions": 0,
            "questions": 0,
            "answers": 0,
        }

        with transaction.atomic():
            for location_data in content:
                location, created = Location.objects.get_or_create(
                    unlock_order=location_data["unlock_order"],
                    defaults={
                        "name": location_data["name"],
                        "description": location_data["description"],
                    },
                )

                counts["locations"] += int(created)

                for mission_data in location_data["missions"]:
                    mission, created = Mission.objects.get_or_create(
                        location=location,
                        position=mission_data["position"],
                        defaults={
                            "title": mission_data["title"],
                            "description": mission_data["description"],
                            "passing_score": mission_data["passing_score"],
                        },
                    )

                    counts["missions"] += int(created)

                    for position, question_data in enumerate(
                        mission_data["questions"], start=1
                    ):
                        question, created = Question.objects.get_or_create(
                            mission=mission,
                            position=position,
                            defaults={
                                "text": question_data["text"],
                                "points": 10,
                            },
                        )

                        counts["questions"] += int(created)

                        if created:
                            for index, text in enumerate(
                                question_data["answers"]
                            ):
                                Answer.objects.create(
                                    question=question,
                                    text=text,
                                    is_correct=(
                                        index == question_data["correct_answer"]
                                    ),
                                )

                                counts["answers"] += 1

        self.stdout.write(
            self.style.SUCCESS("Educational content seeded successfully.")
        )

        for name, count in counts.items():
            self.stdout.write(f"Created {name}: {count}")

    def validate_content(self, content):
        if not isinstance(content, list) or not content:
            raise CommandError("Invalid educational content.")

        for location in content:
            for mission in location["missions"]:
                questions = mission["questions"]
                passing_score = mission["passing_score"]

                if not questions:
                    raise CommandError("A mission must contain questions.")

                if not 0 < passing_score <= len(questions) * 10:
                    raise CommandError("Invalid mission passing score.")

                for question in questions:
                    answers = question["answers"]
                    correct_answer = question["correct_answer"]

                    if len(answers) != 4:
                        raise CommandError(
                            "Each question must have four answers."
                        )

                    if any(
                        not isinstance(answer, str) or not answer.strip()
                        for answer in answers
                    ):
                        raise CommandError("Answers must contain text.")

                    if len(set(answers)) != 4:
                        raise CommandError("Duplicate answers are not allowed.")

                    if type(correct_answer) is not int or not 0 <= correct_answer < 4:
                        raise CommandError("Invalid correct answer index.")