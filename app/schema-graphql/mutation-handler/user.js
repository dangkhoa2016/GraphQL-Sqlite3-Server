const graphql = require('graphql');
const debug = require('debug')('graphql-sqlite3-server:schema-graphql->mutation-handler->user');

const {
  UserType
} = require('../object-type');

const {
  User
} = require('../../models');

const {
  // GraphQLObjectType,
  GraphQLString,
  GraphQLID,
  GraphQLInt,
  GraphQLNonNull,
  // GraphQLBoolean
} = graphql;

module.exports = {
  addUser: {
    type: UserType,
    args: {
      name: {
        type: new GraphQLNonNull(GraphQLString)
      },
      email: {
        type: new GraphQLNonNull(GraphQLString)
      },
      phone: {
        type: GraphQLString
      },
      status: {
        type: GraphQLString
      },
      birthday: {
        type: GraphQLString
      },
      points: { type: GraphQLInt },
    },
    async resolve(parent, args) {
      try {
        let user = User.build({
          name: args.name,
          email: args.email,
          phone: args.phone,
          status: args.status,
          birthday: args.birthday,
          points: args.points || 0,
        });
        user = await user.save();
        return user;
      } catch (ex) {
        debug('Error addUser', ex);
        if (ex.name === 'SequelizeValidationError')
          throw new Error(ex.errors[0].message);
        else
          throw new Error(ex.message);
      }
    },
  },
  updateUser: {
    type: UserType,
    args: {
      name: {
        type: new GraphQLNonNull(GraphQLString)
      },
      email: {
        type: new GraphQLNonNull(GraphQLString)
      },
      phone: {
        type: GraphQLString
      },
      status: {
        type: GraphQLString
      },
      birthday: {
        type: GraphQLString
      },
      points: {
        type: GraphQLInt
      },
      id: { type: new GraphQLNonNull(GraphQLID) },
    },
    async resolve(parent, args) {
      try {
        await User.update({
          name: args.name,
          email: args.email,
          phone: args.phone,
          status: args.status,
          birthday: args.birthday,
          points: args.points || 0,
        }, {
          where: { id: args.id }
        });
        const user = await User.findByPk(args.id);
        return user;
      } catch (ex) {
        debug('Error updateUser', ex);
        if (ex.name === 'SequelizeValidationError')
          throw new Error(ex.errors[0].message);
        else
          throw new Error(ex.message);
      }
    },
  },
  deleteUser: {
    type: UserType,
    args: {
      id: {
        type: new GraphQLNonNull(GraphQLID)
      },
    },
    async resolve(parent, args) {
      try {
        const user = await User.findByPk(args.id);
        if (user)
          await user.destroy();
        return user;
      } catch (ex) {
        debug('Error deleteUser', ex);
        if (ex.name === 'SequelizeValidationError')
          throw new Error(ex.errors[0].message);
        else
          throw new Error(ex.message);
      }
    },
  },
}
