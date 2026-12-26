"""What every route shares: camelCase names, like contracts/letter.schema.json, and one error."""

from ninja import Schema
from pydantic import ConfigDict
from pydantic.alias_generators import to_camel

from shared.errors import ErrorCode


class ApiSchema(Schema):
    """Its router needs by_alias=True to answer in camelCase."""

    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)


class ProblemOut(ApiSchema):
    path: str
    message: str


class ApiError(ApiSchema):
    """`detail` is ready to show, in Spanish. `problems` says where, when there is more than one."""

    code: ErrorCode
    detail: str
    problems: list[ProblemOut]


def errors(*statuses: int) -> dict[int, type[ApiError]]:
    """The error answers of a route: `response={200: Letter, **errors(404)}`."""
    return dict.fromkeys(statuses, ApiError)
